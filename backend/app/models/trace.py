from typing import Optional, Dict, Any, List, Literal
from datetime import datetime
from pydantic import BaseModel, Field


class SpanEvent(BaseModel):
    name: str
    timestamp: datetime
    attributes: Dict[str, Any] = Field(default_factory=dict)


class Span(BaseModel):
    span_id: str = Field(alias="spanId")
    parent_span_id: Optional[str] = Field(None, alias="parentSpanId")
    trace_id: str = Field(alias="traceId")
    operation_name: str = Field(alias="operationName")
    service_name: Optional[str] = Field(None, alias="serviceName")
    start_time: datetime = Field(alias="startTime")
    end_time: datetime = Field(alias="endTime")
    duration_ms: float = Field(alias="durationMs")
    status: Literal["ok", "error", "unset"] = "unset"
    status_message: Optional[str] = Field(None, alias="statusMessage")
    kind: Literal["internal", "server", "client", "producer", "consumer"] = "internal"
    attributes: Dict[str, Any] = Field(default_factory=dict)
    events: List[SpanEvent] = Field(default_factory=list)

    class Config:
        populate_by_name = True


class Trace(BaseModel):
    operation_id: str = Field(alias="operationId")
    operation_name: str = Field(alias="operationName")
    start_time: datetime = Field(alias="startTime")
    end_time: datetime = Field(alias="endTime")
    total_duration_ms: float = Field(alias="totalDurationMs")
    span_count: int = Field(alias="spanCount")
    status: Literal["ok", "error", "partial"] = "ok"
    service_name: Optional[str] = Field(None, alias="serviceName")
    spans: Optional[List[Span]] = None
    root_span: Optional[Span] = Field(None, alias="rootSpan")

    class Config:
        populate_by_name = True


class TraceFilters(BaseModel):
    start_time: datetime = Field(alias="startTime")
    end_time: datetime = Field(alias="endTime")
    operation_name: Optional[str] = Field(None, alias="operationName")
    min_duration_ms: Optional[float] = Field(None, alias="minDurationMs")
    max_duration_ms: Optional[float] = Field(None, alias="maxDurationMs")
    status: Optional[Literal["ok", "error", "all"]] = "all"
    service_name: Optional[str] = Field(None, alias="serviceName")

    class Config:
        populate_by_name = True


class PaginatedTraces(BaseModel):
    items: List[Trace]
    total: int
    page: int
    page_size: int = Field(alias="pageSize")
    has_more: bool = Field(alias="hasMore")

    class Config:
        populate_by_name = True


class AppInsightsInstance(BaseModel):
    id: str
    name: str
    resource_group: str = Field(alias="resourceGroup")
    subscription_id: str = Field(alias="subscriptionId")
    instrumentation_key: Optional[str] = Field(None, alias="instrumentationKey")
    connection_string: Optional[str] = Field(None, alias="connectionString")

    class Config:
        populate_by_name = True
