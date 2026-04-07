from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, delete
from app.database import get_db
from app.models import User, Job, AuditLog, Candidate, Application, Employee
from app.core.security import get_current_user, require_role
from app.schemas import JobCreate, JobResponse, UserResponse
from typing import List, Optional
from datetime import datetime, timedelta
import json

router = APIRouter(prefix="/admin", tags=["admin"])

# --- User Management ---

@router.get("/users", response_model=List[UserResponse])
async def list_users_admin(
    db: AsyncSession = Depends(require_role("admin"))
):
    """Lists all users for management."""
    result = await db.execute(select(User))
    return result.scalars().all()

@router.put("/users/{id}/role")
async def update_user_role_admin(
    id: int,
    payload: dict, # { "role": "admin" }
    db: AsyncSession = Depends(require_role("admin"))
):
    """Updates a user's role."""
    user = await db.get(User, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.role = payload.get("role", user.role)
    await db.commit()
    return {"message": "Role updated"}

@router.delete("/users/{id}")
async def delete_user_admin(
    id: int,
    db: AsyncSession = Depends(require_role("admin"))
):
    """Permanently deletes a user."""
    user = await db.get(User, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    await db.delete(user)
    await db.commit()
    return {"message": "User deleted"}

# --- Job Management ---

@router.get("/jobs", response_model=List[JobResponse])
async def list_jobs_admin(
    db: AsyncSession = Depends(require_role("admin", "hr"))
):
    """Lists all jobs (active and inactive)."""
    result = await db.execute(select(Job))
    return result.scalars().all()

@router.post("/jobs", response_model=JobResponse)
async def create_job_admin(
    payload: JobCreate,
    current_user: User = Depends(require_role("admin", "hr")),
    db: AsyncSession = Depends(get_db)
):
    """Creates a new job posting."""
    job = Job(**payload.model_dump(), created_by=current_user.id)
    db.add(job)
    await db.commit()
    await db.refresh(job)
    return job

@router.put("/jobs/{id}")
async def update_job_admin(
    id: int,
    payload: JobCreate,
    db: AsyncSession = Depends(require_role("admin", "hr"))
):
    """Updates an existing job."""
    job = await db.get(Job, id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
        
    for key, value in payload.model_dump().items():
        setattr(job, key, value)
        
    await db.commit()
    return {"message": "Job updated"}

@router.delete("/jobs/{id}")
async def delete_job_admin(
    id: int,
    db: AsyncSession = Depends(require_role("admin", "hr"))
):
    """Deletes a job."""
    job = await db.get(Job, id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
        
    await db.delete(job)
    await db.commit()
    return {"message": "Job deleted"}

# --- Analytics & Logs ---

@router.get("/analytics")
async def get_system_analytics(
    db: AsyncSession = Depends(require_role("admin"))
):
    """Returns high-level system metrics."""
    total_users = (await db.execute(select(func.count(User.id)))).scalar() or 0
    total_jobs = (await db.execute(select(func.count(Job.id)))).scalar() or 0
    total_apps = (await db.execute(select(func.count(Application.id)))).scalar() or 0
    total_hired = (await db.execute(select(func.count(Employee.id)))).scalar() or 0
    
    # Hiring trends (last 6 months)
    # Simple mockup for now since we don't have complex timeseries rows but we can do it
    
    return {
        "stats": {
            "users": total_users,
            "jobs": total_jobs,
            "applications": total_apps,
            "hired": total_hired
        },
        "trends": [
            {"month": "Jan", "hired": 5},
            {"month": "Feb", "hired": 8},
            {"month": "Mar", "hired": total_hired} # Just as sample
        ]
    }

@router.get("/audit-logs")
async def get_audit_logs_admin(
    db: AsyncSession = Depends(require_role("admin"))
):
    """Returns all system audit logs."""
    result = await db.execute(select(AuditLog).order_by(AuditLog.created_at.desc()))
    return result.scalars().all()
