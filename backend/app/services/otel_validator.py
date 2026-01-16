from typing import List, Dict, Any
import uuid

from ..models import Span, DiagnosticIssue


# OpenTelemetry GenAI Semantic Convention attributes
# Based on https://opentelemetry.io/docs/specs/semconv/gen-ai/

GENAI_REQUIRED_ATTRIBUTES = {
    "gen_ai.system": "The GenAI system (e.g., 'openai', 'anthropic')",
    "gen_ai.request.model": "The model used for the request",
}

GENAI_RECOMMENDED_ATTRIBUTES = {
    "gen_ai.request.max_tokens": "Maximum tokens for completion",
    "gen_ai.request.temperature": "Temperature setting",
    "gen_ai.request.top_p": "Top-p (nucleus sampling) setting",
    "gen_ai.usage.input_tokens": "Number of input tokens",
    "gen_ai.usage.output_tokens": "Number of output tokens",
    "gen_ai.response.finish_reasons": "Reasons for completion finish",
}

GENAI_SPAN_NAME_PATTERN = "{operation_type} {model}"


def _is_genai_span(span: Span) -> bool:
    """Check if a span is a GenAI span based on attributes or name."""
    genai_attrs = [k for k in span.attributes.keys() if k.startswith("gen_ai.")]
    if genai_attrs:
        return True

    # Check for common GenAI operation names
    genai_keywords = ["chat", "completion", "embedding", "llm", "openai", "anthropic", "azure_openai"]
    name_lower = span.operation_name.lower()
    return any(kw in name_lower for kw in genai_keywords)


def validate_genai_conventions(span: Span) -> List[DiagnosticIssue]:
    """Validate a span against OpenTelemetry GenAI Semantic Conventions."""
    issues = []

    if not _is_genai_span(span):
        return issues

    # Check required attributes
    for attr, description in GENAI_REQUIRED_ATTRIBUTES.items():
        if attr not in span.attributes:
            issues.append(
                DiagnosticIssue(
                    id=str(uuid.uuid4()),
                    severity="error",
                    category="genai_convention",
                    message=f"Missing required GenAI attribute: {attr}",
                    spanId=span.span_id,
                    suggestion=f"Add the '{attr}' attribute to this span. {description}",
                )
            )

    # Check recommended attributes
    for attr, description in GENAI_RECOMMENDED_ATTRIBUTES.items():
        if attr not in span.attributes:
            issues.append(
                DiagnosticIssue(
                    id=str(uuid.uuid4()),
                    severity="warning",
                    category="genai_convention",
                    message=f"Missing recommended GenAI attribute: {attr}",
                    spanId=span.span_id,
                    suggestion=f"Consider adding the '{attr}' attribute. {description}",
                )
            )

    # Check token usage consistency
    input_tokens = span.attributes.get("gen_ai.usage.input_tokens")
    output_tokens = span.attributes.get("gen_ai.usage.output_tokens")

    if input_tokens is not None and output_tokens is not None:
        if not isinstance(input_tokens, (int, float)) or not isinstance(output_tokens, (int, float)):
            issues.append(
                DiagnosticIssue(
                    id=str(uuid.uuid4()),
                    severity="warning",
                    category="genai_convention",
                    message="Token count attributes should be numeric",
                    spanId=span.span_id,
                    suggestion="Ensure gen_ai.usage.input_tokens and gen_ai.usage.output_tokens are integers",
                )
            )

    # Check span naming convention
    model = span.attributes.get("gen_ai.request.model", "")
    if model and model not in span.operation_name:
        issues.append(
            DiagnosticIssue(
                id=str(uuid.uuid4()),
                severity="info",
                category="naming",
                message=f"Span name doesn't include the model name",
                spanId=span.span_id,
                suggestion=f"Consider naming the span '{span.operation_name} {model}' for better clarity",
            )
        )

    return issues


def validate_structural_integrity(spans: List[Span]) -> List[DiagnosticIssue]:
    """Validate structural integrity of spans in a trace."""
    issues = []
    span_map = {s.span_id: s for s in spans}

    # Check for orphaned spans
    root_spans = []
    for span in spans:
        if span.parent_span_id:
            if span.parent_span_id not in span_map:
                issues.append(
                    DiagnosticIssue(
                        id=str(uuid.uuid4()),
                        severity="error",
                        category="structural",
                        message=f"Orphaned span: parent '{span.parent_span_id}' not found in trace",
                        spanId=span.span_id,
                        suggestion="Check if the parent span was correctly linked or if it was dropped",
                    )
                )
        else:
            root_spans.append(span)

    # Check for multiple root spans
    if len(root_spans) > 1:
        issues.append(
            DiagnosticIssue(
                id=str(uuid.uuid4()),
                severity="warning",
                category="structural",
                message=f"Multiple root spans detected ({len(root_spans)})",
                spanId=root_spans[0].span_id,
                suggestion="A trace should typically have a single root span. Check if parent IDs are correctly set",
            )
        )

    # Check for no root spans
    if len(root_spans) == 0 and len(spans) > 0:
        issues.append(
            DiagnosticIssue(
                id=str(uuid.uuid4()),
                severity="error",
                category="structural",
                message="No root span found in trace",
                spanId=spans[0].span_id if spans else None,
                suggestion="Every trace should have at least one root span (a span without a parent)",
            )
        )

    return issues


def validate_span_naming(spans: List[Span]) -> List[DiagnosticIssue]:
    """Validate span naming conventions."""
    issues = []

    for span in spans:
        # Check for generic/non-descriptive names
        generic_names = ["span", "operation", "request", "call", "execute", "run"]
        if span.operation_name.lower() in generic_names:
            issues.append(
                DiagnosticIssue(
                    id=str(uuid.uuid4()),
                    severity="warning",
                    category="naming",
                    message=f"Non-descriptive span name: '{span.operation_name}'",
                    spanId=span.span_id,
                    suggestion="Use descriptive span names that indicate the operation being performed",
                )
            )

        # Check for very long names
        if len(span.operation_name) > 100:
            issues.append(
                DiagnosticIssue(
                    id=str(uuid.uuid4()),
                    severity="info",
                    category="naming",
                    message=f"Span name is very long ({len(span.operation_name)} chars)",
                    spanId=span.span_id,
                    suggestion="Consider using a shorter, more concise span name",
                )
            )

    # Check for naming inconsistency
    name_prefixes: Dict[str, List[str]] = {}
    for span in spans:
        prefix = span.operation_name.split()[0] if span.operation_name else ""
        if prefix:
            if prefix not in name_prefixes:
                name_prefixes[prefix] = []
            name_prefixes[prefix].append(span.span_id)

    return issues


def validate_performance(spans: List[Span]) -> List[DiagnosticIssue]:
    """Detect potential performance issues in spans."""
    issues = []

    # Check for unusually long spans
    for span in spans:
        if span.duration_ms > 30000:  # > 30 seconds
            issues.append(
                DiagnosticIssue(
                    id=str(uuid.uuid4()),
                    severity="warning",
                    category="performance",
                    message=f"Long-running span: {span.duration_ms / 1000:.1f}s",
                    spanId=span.span_id,
                    suggestion="Consider optimizing this operation or breaking it into smaller spans",
                )
            )

    # Check for potential N+1 patterns
    operation_counts: Dict[str, int] = {}
    for span in spans:
        if span.kind == "client":
            op = span.operation_name
            operation_counts[op] = operation_counts.get(op, 0) + 1

    for op, count in operation_counts.items():
        if count >= 5:
            # Find one of the spans for this operation
            span_id = next((s.span_id for s in spans if s.operation_name == op), None)
            issues.append(
                DiagnosticIssue(
                    id=str(uuid.uuid4()),
                    severity="warning",
                    category="performance",
                    message=f"Potential N+1 pattern: '{op}' called {count} times",
                    spanId=span_id,
                    suggestion="Consider batching these calls or using caching to reduce redundant operations",
                )
            )

    return issues


def validate_trace(spans: List[Span]) -> List[DiagnosticIssue]:
    """Run all validations on a trace."""
    issues = []

    # Structural validation
    issues.extend(validate_structural_integrity(spans))

    # Per-span validations
    for span in spans:
        issues.extend(validate_genai_conventions(span))

    # Naming validation
    issues.extend(validate_span_naming(spans))

    # Performance validation
    issues.extend(validate_performance(spans))

    return issues
