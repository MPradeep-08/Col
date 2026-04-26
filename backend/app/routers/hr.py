from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.database import get_db
from app.models import Candidate, User, Application, Job, Employee
from app.dependencies import get_current_user, require_role
from typing import List
from datetime import datetime, timedelta
import json

router = APIRouter(prefix="/hr", tags=["hr"])

@router.get("/dashboard")
async def get_hr_dashboard(
    current_user: User = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Returns HR dashboard statistics."""
    from app.models import Interview
    total_candidates = (await db.execute(select(func.count(Candidate.id)))).scalar() or 0
    total_jobs = (await db.execute(select(func.count(Job.id)))).scalar() or 0
    total_applications = (await db.execute(select(func.count(Application.id)))).scalar() or 0
    total_interviews = (await db.execute(select(func.count(Interview.id)))).scalar() or 0
    
    return {
        "stats": {
            "total_candidates": total_candidates,
            "active_jobs": total_jobs,
            "new_applications": total_applications,
            "interviews_scheduled": total_interviews
        },
        "recent_candidates": [],
        "pending_reviews": []
    }

@router.get("/interviews")
async def list_hr_interviews(
    current_user: User = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Lists all scheduled interviews."""
    from app.models import Interview
    result = await db.execute(select(Interview))
    return result.scalars().all()

@router.post("/onboard")
async def quick_onboard_candidate(
    candidate_id: int,
    current_user: User = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Convenience endpoint to onboard a candidate with default values."""
    candidate = await db.get(Candidate, candidate_id)
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    user = await db.get(User, candidate.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User account not found")

    # Prevent duplicate employee record for the same user
    existing_emp = await db.execute(select(Employee).where(Employee.user_id == user.id))
    if existing_emp.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="This candidate is already onboarded as an employee")

    # Update role
    user.role = "employee"
    
    # Create employee profile
    employee = Employee(
        user_id=user.id,
        candidate_id=candidate.id,
        department=candidate.domain or "Engineering",
        position="Associate Engineer", # Default position
        salary=75000.0, # Default salary
        hire_date=datetime.utcnow()
    )
    
    # Update candidate status
    candidate.status = "hired"
    
    db.add(employee)
    await db.commit()
    return {"message": "Onboarding complete", "employee_id": employee.id}

@router.get("/reports")
async def get_hr_reports_summary(
    current_user: User = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Returns HR reports summary."""
    return {
        "hiring_funnel": {},
        "department_stats": {},
        "time_to_hire": 0
    }

@router.get("/candidates")
async def list_candidates_hr(
    status_filter: str = None,
    current_user: User = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Lists all candidates, dynamically computing ai_score as the maximum interview score."""
    from app.models import Interview
    stmt = select(Candidate)
    if status_filter and status_filter != 'all':
        stmt = stmt.where(Candidate.status == status_filter)
    result = await db.execute(stmt)
    candidates = result.scalars().all()
    
    out = []
    for c in candidates:
        # Fetch highest interview score
        int_stmt = select(func.max(Interview.score)).where(Interview.candidate_id == c.id)
        int_res = await db.execute(int_stmt)
        max_int_score = int_res.scalar() or 0.0
        
        out.append({
            "id": c.id,
            "full_name": c.full_name,
            "email": c.email,
            "domain": c.domain,
            "status": c.status,
            "ai_score": round(max_int_score), # Using interview score
            "resume_path": c.resume_path
        })
    return out

@router.put("/candidates/{id}/status")
async def update_candidate_status_hr(
    id: int,
    payload: dict,
    current_user: User = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Updates the status of a candidate."""
    candidate = await db.get(Candidate, id)
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    new_status = payload.get("status", candidate.status)
    # Validate against allowed candidate statuses
    allowed_statuses = ['pending', 'reviewed', 'interviewed', 'accepted', 'rejected', 'hired']
    if new_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status. Must be one of: {', '.join(allowed_statuses)}"
        )

    candidate.status = new_status
    await db.commit()
    return {"message": "Status updated"}

@router.get("/applications")
async def list_applications_hr(
    job_id: int = None,
    current_user: User = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Lists applications, optionally filtered by job_id."""
    from sqlalchemy.orm import joinedload
    stmt = select(Application).options(joinedload(Application.candidate))
    if job_id:
        stmt = stmt.where(Application.job_id == job_id)
    result = await db.execute(stmt)
    apps = result.scalars().all()
    
    return [
        {
            "id": app.id,
            "job_id": app.job_id,
            "candidate_id": app.candidate_id,
            "status": app.status,
            "score": app.score,
            "created_at": app.created_at.isoformat() if hasattr(app, 'created_at') else None,
            "candidate": {
                "id": app.candidate.id,
                "full_name": app.candidate.full_name,
                "email": app.candidate.email,
                "ai_score": app.score  # Using the application's AI score for the candidate display
            } if app.candidate else None
        }
        for app in apps
    ]

@router.get("/reports/hiring")
async def get_hiring_report(
    current_user: User = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Returns hiring trends, funnel stats, and efficiency KPIs."""
    from app.models import Interview
    last_30 = datetime.utcnow() - timedelta(days=30)
    
    # Funnel
    stmt = select(Application.status, func.count(Application.id)).group_by(Application.status)
    res = await db.execute(stmt)
    funnel = {row[0]: row[1] for row in res.all()}
    
    # Hired
    stmt_hires = select(func.count(Employee.id)).where(Employee.hire_date >= last_30)
    hires_res = await db.execute(stmt_hires)
    hired_count = hires_res.scalar() or 0

    # Efficiency KPIs
    # 1. Quality of Hire (Avg interview score)
    quality_stmt = select(func.avg(Interview.score)).where(Interview.score > 0)
    quality_res = await db.execute(quality_stmt)
    quality_score = round(float(quality_res.scalar() or 0))
    
    # 2. Time to Hire (Avg days between candidate creation and employee hire date)
    tth_stmt = select(func.avg(func.extract('epoch', Employee.hire_date) - func.extract('epoch', Candidate.created_at))).join(Candidate, Employee.candidate_id == Candidate.id)
    tth_res = await db.execute(tth_stmt)
    tth_seconds = tth_res.scalar() or 0
    time_to_hire_days = round(tth_seconds / 86400) if tth_seconds > 0 else 0
    
    # 3. Application Growth (Current 30 days vs previous 30 days)
    prev_60 = last_30 - timedelta(days=30)
    cur_apps = (await db.execute(select(func.count(Application.id)).where(Application.applied_at >= last_30))).scalar() or 0
    prev_apps = (await db.execute(select(func.count(Application.id)).where(Application.applied_at >= prev_60).where(Application.applied_at < last_30))).scalar() or 0
    
    growth = 0
    if prev_apps > 0:
        growth = round(((cur_apps - prev_apps) / prev_apps) * 100)
    elif cur_apps > 0:
        growth = 100

    # Department breakdown
    dept_stmt = select(Candidate.domain, func.count(Candidate.id)).group_by(Candidate.domain)
    dept_res = await db.execute(dept_stmt)
    dept_breakdown = [{"name": row[0] or "General", "count": row[1]} for row in dept_res.all()]

    return {
        "funnel": {
            "applied": funnel.get('applied', 0),
            "interviewed": funnel.get('interviewed', 0),
            "offered": funnel.get('offered', 0),
        },
        "hired_last_30_days": hired_count,
        "time_to_hire": time_to_hire_days,
        "quality_score": quality_score,
        "growth": growth,
        "department_breakdown": dept_breakdown
    }

@router.get("/reports/department-stats")
async def get_dept_stats(
    current_user: User = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Returns employee distribution by department."""
    stmt = select(Employee.department, func.count(Employee.id)).group_by(Employee.department)
    res = await db.execute(stmt)
    return {row[0]: row[1] for row in res.all()}
