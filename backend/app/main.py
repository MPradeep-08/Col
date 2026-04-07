from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.config import settings
from app.database import init_db
from app.routers import auth, candidate, hr, admin, employee, interview
from app.utils import logger
import os

# --- Rate Limiting ---
limiter = Limiter(key_func=get_remote_address)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Handles startup and shutdown events."""
    logger.info("Starting AI Virtual HR System...")
    # Initialize DB (creates tables if they don't exist)
    await init_db()
    
    # Ensure uploads directory exists
    if not os.path.exists("uploads"):
        os.makedirs("uploads")
        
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

# CORS configuration
origins = [settings.FRONTEND_URL] if settings.FRONTEND_URL else ["http://localhost:5173", "http://127.0.0.1:5173"]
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

# Static Files (Resumes/Uploads)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

@app.get("/")
async def root():
    return {"message": "AI Virtual HR System API is running"}

@app.get("/health")
async def health():
    return {"status": "healthy", "timestamp": os.getloadavg() if hasattr(os, 'getloadavg') else "available"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
