from typing import Optional, Dict, Any, List, Literal
from datetime import datetime
from pydantic import BaseModel, Field


class DiagnosticIssue(BaseModel):
    id: str
    severity: Literal["error", "warning", "info"]
    category: Literal["structural", "genai_convention", "naming", "performance", "other"]
    message: str
    span_id: Optional[str] = Field(None, alias="spanId")
    suggestion: str
    details: Optional[Dict[str, Any]] = None

    class Config:
        populate_by_name = True


class TraceAnalysis(BaseModel):
    operation_id: str = Field(alias="operationId")
    analyzed_at: datetime = Field(alias="analyzedAt")
    issues: List[DiagnosticIssue]
    summary: str
    health_score: int = Field(alias="healthScore")

    class Config:
        populate_by_name = True


class IssueSummary(BaseModel):
    by_category: Dict[str, int] = Field(alias="byCategory")
    by_severity: Dict[str, int] = Field(alias="bySeverity")

    class Config:
        populate_by_name = True


class CommonIssue(BaseModel):
    issue: str
    count: int
    category: str


class BatchDiagnostics(BaseModel):
    id: str
    analyzed_at: datetime = Field(alias="analyzedAt")
    analyzed_count: int = Field(alias="analyzedCount")
    time_range: Dict[str, datetime] = Field(alias="timeRange")
    issue_summary: IssueSummary = Field(alias="issueSummary")
    common_issues: List[CommonIssue] = Field(alias="commonIssues")
    recommendations: List[str]
    health_score: int = Field(alias="healthScore")

    class Config:
        populate_by_name = True


class BatchDiagnosticsRequest(BaseModel):
    instance_id: str = Field(alias="instanceId")
    time_range: Dict[str, datetime] = Field(alias="timeRange")
    filters: Optional[Dict[str, Any]] = None
    sample_size: int = Field(100, alias="sampleSize")

    class Config:
        populate_by_name = True
