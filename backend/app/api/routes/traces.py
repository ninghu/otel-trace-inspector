from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from ..deps import get_insights_service, get_current_user
from ...core import TokenData
from ...services import AppInsightsService, analyze_trace_with_llm
from ...models import Trace, PaginatedTraces, TraceAnalysis

router = APIRouter(prefix="/traces", tags=["traces"])


@router.get("", response_model=PaginatedTraces)
async def list_traces(
    startTime: datetime = Query(..., description="Start time for trace query"),
    endTime: datetime = Query(..., description="End time for trace query"),
    operationName: Optional[str] = Query(None, description="Filter by operation name"),
    minDurationMs: Optional[float] = Query(None, description="Minimum duration in ms"),
    status: Optional[str] = Query("all", description="Filter by status"),
    page: int = Query(1, ge=1, description="Page number"),
    pageSize: int = Query(50, ge=1, le=100, description="Page size"),
    user: TokenData = Depends(get_current_user),
    service: AppInsightsService = Depends(get_insights_service),
):
    """List traces with optional filters."""
    try:
        return await service.query_traces(
            start_time=startTime,
            end_time=endTime,
            operation_name=operationName,
            min_duration_ms=minDurationMs,
            status=status,
            page=page,
            page_size=pageSize,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{operation_id}", response_model=Trace)
async def get_trace(
    operation_id: str,
    user: TokenData = Depends(get_current_user),
    service: AppInsightsService = Depends(get_insights_service),
):
    """Get detailed trace information including all spans."""
    try:
        trace = await service.get_trace_details(operation_id)
        if not trace:
            raise HTTPException(status_code=404, detail="Trace not found")
        return trace
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{operation_id}/analyze", response_model=TraceAnalysis)
async def analyze_trace(
    operation_id: str,
    user: TokenData = Depends(get_current_user),
    service: AppInsightsService = Depends(get_insights_service),
):
    """Analyze a trace using LLM-powered diagnostics."""
    try:
        trace = await service.get_trace_details(operation_id)
        if not trace:
            raise HTTPException(status_code=404, detail="Trace not found")

        analysis = await analyze_trace_with_llm(trace)
        return analysis
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
