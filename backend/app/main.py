from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
from sqlalchemy import text
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.config import settings
from app.database import init_db
from app.routers import auth, candidate, hr, admin, employee, interview, chatbot, jobs, notifications, audit, applications
from app.utils import logger
from app.core.resilience import redis_cb, db_limiter
from app.core.cache import get_metrics
# Module resolution check
import os

# --- Rate Limiting ---
limiter = Limiter(key_func=get_remote_address)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Handles startup and shutdown events."""
    logger.info("=" * 50)
    logger.info("Starting AI Virtual HR System...")
    logger.info(f"Database URL: {settings.DATABASE_URL[:30]}...")
    logger.info(f"Redis Enabled: {bool(settings.REDIS_URL)}")
    logger.info(f"AI Enabled: {settings.ENABLE_AI}")
    logger.info("=" * 50)
    # Initialize DB (creates tables if they don't exist)
    await init_db()
    os.makedirs("uploads", exist_ok=True)
        
    yield
    logger.info("Shutting down AI Virtual HR System...")

app = FastAPI(
    title="AI Virtual HR Management System",
    description="Full-stack HR system with AI resume parsing and interview evaluation.",
    version="1.0.0",
    lifespan=lifespan
)

# --- Middleware ---
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

import time

@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = time.perf_counter()
    response = await call_next(request)
    process_time = time.perf_counter() - start_time
    if process_time > 0.1:
        logger.warning(f"Slow request: {request.url.path} took {process_time:.4f}s")
    response.headers["X-Process-Time"] = str(process_time)
    return response

# CORS configuration
origins = settings.ALLOWED_ORIGINS.split(",") if settings.ALLOWED_ORIGINS else ["http://localhost:5173", "http://127.0.0.1:5173"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Routes ---
# API Prefix /api as per frontend proxy expectation
api_prefix = "/api"
app.include_router(auth.router, prefix=api_prefix)
app.include_router(candidate.router, prefix=api_prefix)
app.include_router(interview.router, prefix=api_prefix)
app.include_router(hr.router, prefix=api_prefix)
app.include_router(admin.router, prefix=api_prefix)
app.include_router(employee.router, prefix=api_prefix)
app.include_router(jobs.router, prefix=f"{api_prefix}/jobs")
app.include_router(chatbot.router, prefix=f"{api_prefix}/chatbot")
app.include_router(notifications.router, prefix=f"{api_prefix}/notifications")
app.include_router(audit.router, prefix=f"{api_prefix}/audit")
app.include_router(applications.router, prefix=f"{api_prefix}/applications")

# Static Files (Resumes/Uploads)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

@app.get("/")
async def root():
    return {"message": "AI Virtual HR System API is running"}

@app.get("/health")
async def health():
    """Comprehensive health check with database connectivity test."""
    db_status = "unknown"
    try:
        from app.database import AsyncSessionLocal
        async with AsyncSessionLocal() as session:
            result = await session.execute(text("SELECT 1"))
            db_status = "connected" if result.scalar() == 1 else "error"
    except Exception as e:
        db_status = f"error: {str(e)[:50]}"
    
    return {
        "status": "healthy" if db_status == "connected" else "degraded",
        "database": db_status,
        "redis_circuit": redis_cb.state.value,
        "db_concurrency": db_limiter.semaphore._value if hasattr(db_limiter.semaphore, '_value') else "unknown",
        "cache_metrics": get_metrics(),
        "timestamp": os.getloadavg() if hasattr(os, 'getloadavg') else "available"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        reload_dirs=["app"],          # Only watch the app/ folder
        reload_excludes=[".venv", "tests", "__pycache__", "*.pyc"],
    )

