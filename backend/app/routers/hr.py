from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.database import get_db
from app.models import Candidate, User, Application, Job, Employee
from app.core.security import get_current_user, require_role
from typing import List
from datetime import datetime, timedelta
import json

router = APIRouter(prefix="/hr", tags=["hr"])

@router.get("/candidates")
async def list_candidates_hr(
    status_filter: str = None,
    db: AsyncSession = Depends(require_role("hr", "admin"))
):
    """Lists all candidates with optional status filtering."""
    stmt = select(Candidate)
    if status_filter:
        stmt = stmt.where(Candidate.status == status_filter)
    
    result = await db.execute(stmt)
    return result.scalars().all()

@router.put("/candidates/{id}/status")
async def update_candidate_status_hr(
    id: int,
    payload: dict, # { "status": "reviewed" }
    db: AsyncSession = Depends(require_role("hr", "admin"))
):
    """Updates the status of a candidate."""
    candidate = await db.get(Candidate, id)
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
        
    candidate.status = payload.get("status", candidate.status)
    await db.commit()
    return {"message": "Status updated"}

@router.get("/reports/hiring")
async def get_hiring_report(
    db: AsyncSession = Depends(require_role("hr", "admin"))
):
    """Returns hiring trends and funnel stats."""
    # Applications over last 30 days
    last_30 = datetime.utcnow() - timedelta(days=30)
    
    # Counts by status
    stmt = select(Application.status, func.count(Application.id)).group_by(Application.status)
    res = await db.execute(stmt)
    funnel = {row[0]: row[1] for row in res.all()}
    
    # Recent hires (Employees created in last 30 days)
    stmt_hires = select(func.count(Employee.id)).where(Employee.hire_date >= last_30)
    hires_res = await db.execute(stmt_hires)
    hired_count = hires_res.scalar() or 0
    
    return {
        "funnel": funnel,
        "hired_last_30_days": hired_count,
        "total_candidates": (await db.execute(select(func.count(Candidate.id)))).scalar() or 0
    }

@router.get("/reports/department-stats")
async def get_dept_stats(
    db: AsyncSession = Depends(require_role("hr", "admin"))
):
    """Returns employee distribution by department."""
    stmt = select(Employee.department, func.count(Employee.id)).group_by(Employee.department)
    res = await db.execute(stmt)
    return {row[0]: row[1] for row in res.all()}
