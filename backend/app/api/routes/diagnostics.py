from typing import Optional
from fastapi import APIRouter, Depends, HTTPException

from ..deps import get_insights_service, get_current_user
from ...core import TokenData
from ...services import AppInsightsService, run_batch_diagnostics
from ...models import BatchDiagnostics, BatchDiagnosticsRequest

router = APIRouter(prefix="/diagnostics", tags=["diagnostics"])

# In-memory storage for latest diagnostics (in production, use a database)
_latest_diagnostics: Optional[BatchDiagnostics] = None


@router.post("/batch", response_model=BatchDiagnostics)
async def run_batch_analysis(
    request: BatchDiagnosticsRequest,
    user: TokenData = Depends(get_current_user),
    service: AppInsightsService = Depends(get_insights_service),
):
    """Run batch diagnostics across multiple traces."""
    global _latest_diagnostics

    try:
        # Query traces for the time range
        traces_response = await service.query_traces(
            start_time=request.time_range["start"],
            end_time=request.time_range["end"],
            page=1,
            page_size=min(request.sample_size, 100),
        )

        # Get full details for each trace
        full_traces = []
        for trace in traces_response.items[:request.sample_size]:
            full_trace = await service.get_trace_details(trace.operation_id)
            if full_trace:
                full_traces.append(full_trace)

        # Run batch diagnostics
        diagnostics = await run_batch_diagnostics(
            traces=full_traces,
            time_range={
                "start": request.time_range["start"],
                "end": request.time_range["end"],
            },
        )

        _latest_diagnostics = diagnostics
        return diagnostics

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/summary", response_model=Optional[BatchDiagnostics])
async def get_diagnostics_summary(
    user: TokenData = Depends(get_current_user),
):
    """Get the latest batch diagnostics summary."""
    return _latest_diagnostics
