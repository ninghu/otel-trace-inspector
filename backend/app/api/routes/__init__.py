from .insights import router as insights_router
from .traces import router as traces_router
from .diagnostics import router as diagnostics_router

__all__ = ["insights_router", "traces_router", "diagnostics_router"]
