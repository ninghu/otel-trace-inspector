from typing import List, Optional
from datetime import datetime, timedelta
import logging

from azure.monitor.query import LogsQueryStatus
from azure.core.exceptions import HttpResponseError

from ..core import get_azure_client
from ..models import Trace, Span, SpanEvent, PaginatedTraces, AppInsightsInstance

logger = logging.getLogger(__name__)


class AppInsightsService:
    def __init__(self):
        self.azure_client = get_azure_client()
        self._connected_instance: Optional[AppInsightsInstance] = None
        self._workspace_id: Optional[str] = None

    def set_instance(self, instance: AppInsightsInstance, workspace_id: str):
        """Set the connected Application Insights instance."""
        self._connected_instance = instance
        self._workspace_id = workspace_id

    async def list_instances(self, subscription_ids: List[str]) -> List[AppInsightsInstance]:
        """List all Application Insights instances the user has access to."""
        instances = []

        for sub_id in subscription_ids:
            try:
                resource_client = self.azure_client.get_resource_client(sub_id)
                resources = resource_client.resources.list(
                    filter="resourceType eq 'Microsoft.Insights/components'"
                )

                for resource in resources:
                    instances.append(
                        AppInsightsInstance(
                            id=resource.id,
                            name=resource.name,
                            resource_group=resource.id.split("/")[4] if resource.id else "",
                            subscription_id=sub_id,
                        )
                    )
            except HttpResponseError as e:
                logger.warning(f"Failed to list resources in subscription {sub_id}: {e}")

        return instances

    async def query_traces(
        self,
        start_time: datetime,
        end_time: datetime,
        operation_name: Optional[str] = None,
        min_duration_ms: Optional[float] = None,
        status: Optional[str] = None,
        page: int = 1,
        page_size: int = 50,
    ) -> PaginatedTraces:
        """Query traces from Application Insights."""
        if not self._workspace_id:
            raise ValueError("No Application Insights instance connected")

        logs_client = self.azure_client.get_logs_client()

        # Build KQL query
        where_clauses = []
        if operation_name:
            where_clauses.append(f"operation_Name contains '{operation_name}'")
        if min_duration_ms:
            where_clauses.append(f"duration > {min_duration_ms}")
        if status and status != "all":
            success_filter = "success == true" if status == "ok" else "success == false"
            where_clauses.append(success_filter)

        where_clause = " and ".join(where_clauses) if where_clauses else "true"
        offset = (page - 1) * page_size

        query = f"""
        requests
        | where timestamp between (datetime({start_time.isoformat()}) .. datetime({end_time.isoformat()}))
        | where {where_clause}
        | summarize
            startTime = min(timestamp),
            endTime = max(timestamp),
            totalDurationMs = sum(duration),
            spanCount = count()
            by operation_Id, operation_Name, cloud_RoleName
        | extend status = iff(totalDurationMs > 0, 'ok', 'error')
        | order by startTime desc
        | project
            operationId = operation_Id,
            operationName = operation_Name,
            serviceName = cloud_RoleName,
            startTime,
            endTime,
            totalDurationMs,
            spanCount,
            status
        """

        count_query = f"""
        requests
        | where timestamp between (datetime({start_time.isoformat()}) .. datetime({end_time.isoformat()}))
        | where {where_clause}
        | summarize by operation_Id
        | count
        """

        try:
            # Get total count
            count_result = logs_client.query_workspace(
                workspace_id=self._workspace_id,
                query=count_query,
                timespan=timedelta(days=7),
            )
            total = 0
            if count_result.status == LogsQueryStatus.SUCCESS:
                for table in count_result.tables:
                    for row in table.rows:
                        total = row[0]

            # Get paginated results
            paginated_query = f"{query} | skip {offset} | take {page_size}"
            result = logs_client.query_workspace(
                workspace_id=self._workspace_id,
                query=paginated_query,
                timespan=timedelta(days=7),
            )

            traces = []
            if result.status == LogsQueryStatus.SUCCESS:
                for table in result.tables:
                    for row in table.rows:
                        traces.append(
                            Trace(
                                operationId=str(row[0]),
                                operationName=str(row[1]) if row[1] else "Unknown",
                                serviceName=str(row[2]) if row[2] else None,
                                startTime=row[3],
                                endTime=row[4],
                                totalDurationMs=float(row[5]) if row[5] else 0,
                                spanCount=int(row[6]) if row[6] else 0,
                                status=str(row[7]) if row[7] else "ok",
                            )
                        )

            return PaginatedTraces(
                items=traces,
                total=total,
                page=page,
                pageSize=page_size,
                hasMore=offset + len(traces) < total,
            )

        except HttpResponseError as e:
            logger.error(f"Failed to query traces: {e}")
            raise

    async def get_trace_details(self, operation_id: str) -> Optional[Trace]:
        """Get detailed trace information including all spans."""
        if not self._workspace_id:
            raise ValueError("No Application Insights instance connected")

        logs_client = self.azure_client.get_logs_client()

        query = f"""
        union requests, dependencies, traces, exceptions
        | where operation_Id == '{operation_id}'
        | extend
            spanId = coalesce(id, tostring(hash(message))),
            parentSpanId = operation_ParentId,
            operationName = coalesce(name, message, 'Unknown'),
            serviceName = cloud_RoleName,
            startTime = timestamp,
            durationMs = coalesce(duration, 0),
            spanKind = case(
                itemType == 'request', 'server',
                itemType == 'dependency', 'client',
                'internal'
            ),
            spanStatus = iff(success == true or severityLevel < 3, 'ok', 'error')
        | project
            spanId,
            parentSpanId,
            traceId = operation_Id,
            operationName,
            serviceName,
            startTime,
            endTime = startTime + totimespan(durationMs * 1ms),
            durationMs,
            kind = spanKind,
            status = spanStatus,
            statusMessage = coalesce(resultCode, tostring(severityLevel)),
            customDimensions
        | order by startTime asc
        """

        try:
            result = logs_client.query_workspace(
                workspace_id=self._workspace_id,
                query=query,
                timespan=timedelta(days=7),
            )

            spans = []
            if result.status == LogsQueryStatus.SUCCESS:
                for table in result.tables:
                    for row in table.rows:
                        # Parse custom dimensions as attributes
                        attributes = {}
                        if row[11]:  # customDimensions
                            try:
                                import json
                                attributes = json.loads(str(row[11])) if isinstance(row[11], str) else dict(row[11])
                            except (json.JSONDecodeError, TypeError):
                                pass

                        spans.append(
                            Span(
                                spanId=str(row[0]),
                                parentSpanId=str(row[1]) if row[1] else None,
                                traceId=str(row[2]),
                                operationName=str(row[3]) if row[3] else "Unknown",
                                serviceName=str(row[4]) if row[4] else None,
                                startTime=row[5],
                                endTime=row[6],
                                durationMs=float(row[7]) if row[7] else 0,
                                kind=str(row[8]) if row[8] else "internal",
                                status=str(row[9]) if row[9] else "ok",
                                statusMessage=str(row[10]) if row[10] else None,
                                attributes=attributes,
                                events=[],
                            )
                        )

            if not spans:
                return None

            # Build trace from spans
            root_span = next((s for s in spans if not s.parent_span_id), spans[0] if spans else None)
            total_duration = max(s.duration_ms for s in spans) if spans else 0
            has_error = any(s.status == "error" for s in spans)

            return Trace(
                operationId=operation_id,
                operationName=root_span.operation_name if root_span else "Unknown",
                serviceName=root_span.service_name if root_span else None,
                startTime=min(s.start_time for s in spans),
                endTime=max(s.end_time for s in spans),
                totalDurationMs=total_duration,
                spanCount=len(spans),
                status="error" if has_error else "ok",
                spans=spans,
                rootSpan=root_span,
            )

        except HttpResponseError as e:
            logger.error(f"Failed to get trace details: {e}")
            raise


# Singleton instance
_app_insights_service: Optional[AppInsightsService] = None


def get_app_insights_service() -> AppInsightsService:
    global _app_insights_service
    if _app_insights_service is None:
        _app_insights_service = AppInsightsService()
    return _app_insights_service
