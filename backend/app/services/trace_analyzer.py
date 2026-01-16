from typing import List, Optional
from datetime import datetime
import json
import uuid
import logging

from openai import AzureOpenAI

from ..core import get_settings
from ..models import Trace, Span, DiagnosticIssue, TraceAnalysis, BatchDiagnostics, IssueSummary, CommonIssue
from .otel_validator import validate_trace

logger = logging.getLogger(__name__)

ANALYSIS_SYSTEM_PROMPT = """You are an expert in distributed tracing and OpenTelemetry.
Analyze the provided trace data and identify issues, focusing on:
1. Structural problems (parent/child relationships, orphaned spans)
2. OpenTelemetry GenAI Semantic Convention violations
3. Naming inconsistencies
4. Performance issues

Respond with a JSON object containing:
- issues: array of issues found, each with:
  - severity: "error", "warning", or "info"
  - category: "structural", "genai_convention", "naming", "performance", or "other"
  - message: brief description of the issue
  - span_id: the affected span ID (if applicable)
  - suggestion: how to fix the issue
- summary: a brief 1-2 sentence summary of the trace health
- health_score: an integer from 0-100 representing overall trace health

Be thorough but practical. Focus on actionable issues."""


def _create_openai_client() -> Optional[AzureOpenAI]:
    """Create Azure OpenAI client."""
    settings = get_settings()
    if not settings.azure_openai_endpoint or not settings.azure_openai_api_key:
        return None

    return AzureOpenAI(
        azure_endpoint=settings.azure_openai_endpoint,
        api_key=settings.azure_openai_api_key,
        api_version="2024-02-15-preview",
    )


def _prepare_trace_for_analysis(trace: Trace) -> str:
    """Prepare trace data for LLM analysis."""
    spans_data = []
    for span in trace.spans or []:
        spans_data.append({
            "span_id": span.span_id,
            "parent_span_id": span.parent_span_id,
            "operation_name": span.operation_name,
            "service_name": span.service_name,
            "duration_ms": span.duration_ms,
            "kind": span.kind,
            "status": span.status,
            "attributes": dict(span.attributes),
        })

    return json.dumps({
        "operation_id": trace.operation_id,
        "operation_name": trace.operation_name,
        "total_duration_ms": trace.total_duration_ms,
        "span_count": trace.span_count,
        "spans": spans_data,
    }, indent=2)


async def analyze_trace_with_llm(trace: Trace) -> TraceAnalysis:
    """Analyze a trace using Azure OpenAI LLM."""
    # First, run rule-based validation
    rule_issues = validate_trace(trace.spans or [])

    # Then, if LLM is available, get additional insights
    llm_issues: List[DiagnosticIssue] = []
    llm_summary = ""
    llm_health_score = 100

    client = _create_openai_client()
    settings = get_settings()

    if client:
        try:
            trace_data = _prepare_trace_for_analysis(trace)

            response = client.chat.completions.create(
                model=settings.azure_openai_deployment,
                messages=[
                    {"role": "system", "content": ANALYSIS_SYSTEM_PROMPT},
                    {"role": "user", "content": f"Analyze this trace:\n\n{trace_data}"},
                ],
                response_format={"type": "json_object"},
                max_tokens=2000,
                temperature=0.3,
            )

            result = json.loads(response.choices[0].message.content or "{}")

            # Parse LLM issues
            for issue_data in result.get("issues", []):
                llm_issues.append(
                    DiagnosticIssue(
                        id=str(uuid.uuid4()),
                        severity=issue_data.get("severity", "info"),
                        category=issue_data.get("category", "other"),
                        message=issue_data.get("message", ""),
                        spanId=issue_data.get("span_id"),
                        suggestion=issue_data.get("suggestion", ""),
                    )
                )

            llm_summary = result.get("summary", "")
            llm_health_score = result.get("health_score", 100)

        except Exception as e:
            logger.error(f"LLM analysis failed: {e}")
            llm_summary = "LLM analysis unavailable. Showing rule-based validation results only."

    # Combine rule-based and LLM issues, avoiding duplicates
    all_issues = rule_issues.copy()
    existing_messages = {i.message for i in rule_issues}
    for issue in llm_issues:
        if issue.message not in existing_messages:
            all_issues.append(issue)

    # Calculate final health score
    error_count = sum(1 for i in all_issues if i.severity == "error")
    warning_count = sum(1 for i in all_issues if i.severity == "warning")
    health_score = max(0, llm_health_score - (error_count * 15) - (warning_count * 5))

    # Generate summary if not from LLM
    if not llm_summary:
        if error_count == 0 and warning_count == 0:
            llm_summary = "This trace appears healthy with no significant issues detected."
        else:
            llm_summary = f"Found {error_count} errors and {warning_count} warnings in this trace."

    return TraceAnalysis(
        operationId=trace.operation_id,
        analyzedAt=datetime.utcnow(),
        issues=all_issues,
        summary=llm_summary,
        healthScore=health_score,
    )


async def run_batch_diagnostics(
    traces: List[Trace],
    time_range: dict,
) -> BatchDiagnostics:
    """Run diagnostics across multiple traces and aggregate results."""
    all_issues: List[DiagnosticIssue] = []
    total_health_score = 0

    for trace in traces:
        analysis = await analyze_trace_with_llm(trace)
        all_issues.extend(analysis.issues)
        total_health_score += analysis.health_score

    avg_health_score = total_health_score // len(traces) if traces else 100

    # Aggregate by category
    by_category: dict = {}
    by_severity: dict = {}
    issue_counts: dict = {}

    for issue in all_issues:
        by_category[issue.category] = by_category.get(issue.category, 0) + 1
        by_severity[issue.severity] = by_severity.get(issue.severity, 0) + 1

        # Track common issues
        key = f"{issue.category}:{issue.message}"
        issue_counts[key] = issue_counts.get(key, 0) + 1

    # Get top common issues
    common_issues = []
    for key, count in sorted(issue_counts.items(), key=lambda x: -x[1])[:10]:
        category, message = key.split(":", 1)
        common_issues.append(CommonIssue(issue=message, count=count, category=category))

    # Generate recommendations
    recommendations = _generate_recommendations(by_category, by_severity, common_issues)

    return BatchDiagnostics(
        id=str(uuid.uuid4()),
        analyzedAt=datetime.utcnow(),
        analyzedCount=len(traces),
        timeRange=time_range,
        issueSummary=IssueSummary(byCategory=by_category, bySeverity=by_severity),
        commonIssues=common_issues,
        recommendations=recommendations,
        healthScore=avg_health_score,
    )


def _generate_recommendations(
    by_category: dict,
    by_severity: dict,
    common_issues: List[CommonIssue],
) -> List[str]:
    """Generate actionable recommendations based on diagnostics results."""
    recommendations = []

    # Category-based recommendations
    if by_category.get("genai_convention", 0) > 0:
        recommendations.append(
            "Review OpenTelemetry GenAI Semantic Conventions and ensure all LLM spans "
            "include required attributes like gen_ai.system and gen_ai.request.model."
        )

    if by_category.get("structural", 0) > 0:
        recommendations.append(
            "Check span parent-child relationships. Ensure all spans have valid parent IDs "
            "and that there's a single root span per trace."
        )

    if by_category.get("performance", 0) > 0:
        recommendations.append(
            "Consider optimizing long-running operations and batch repetitive calls "
            "to avoid N+1 query patterns."
        )

    if by_category.get("naming", 0) > 0:
        recommendations.append(
            "Standardize span naming conventions across your services. "
            "Use descriptive names that include the operation type and relevant context."
        )

    # Severity-based recommendations
    error_count = by_severity.get("error", 0)
    if error_count > 10:
        recommendations.append(
            f"High error rate detected ({error_count} errors). "
            "Prioritize fixing structural and convention violations."
        )

    # Common issue recommendations
    for issue in common_issues[:3]:
        if issue.count >= 5:
            recommendations.append(
                f"Frequently occurring issue ({issue.count}x): {issue.issue}. "
                "Consider a systematic fix across affected services."
            )

    if not recommendations:
        recommendations.append(
            "Your traces are looking healthy! Continue following OpenTelemetry best practices."
        )

    return recommendations
