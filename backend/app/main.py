from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .core import get_settings
from .api import insights_router, traces_router, diagnostics_router

settings = get_settings()

app = FastAPI(
    title="OTel Trace Inspector API",
    description="API for analyzing Application Insights traces with LLM-powered diagnostics",
    version="1.0.0",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(insights_router, prefix="/api")
app.include_router(traces_router, prefix="/api")
app.include_router(diagnostics_router, prefix="/api")


@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "version": "1.0.0"}


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "name": "OTel Trace Inspector API",
        "version": "1.0.0",
        "docs": "/docs",
    }
