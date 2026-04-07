from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func
from app.database import get_db
from app.models import Application, Job, Candidate, User
from app.dependencies import get_current_user, require_role
from app.utils import notify
from typing import List, Optional

router = APIRouter(tags=["applications"])

@router.post("/apply", status_code=status.HTTP_201_CREATED)
async def apply_for_job(
    job_id: int, 
    db: AsyncSession = Depends(get_db), 
    current_user: User = Depends(require_role(["candidate"]))
):
    """Creates application for current candidate."""
    # PROFILE COMPLETE CHECK: If candidate has no phone → 400
    # Current User might have phone if they just registered or updated
    # Let's check user table first then candidate table
    if not current_user.phone:
        raise HTTPException(status_code=400, detail="Please complete your profile (add phone number) before applying")

    # Ensure current user is a candidate and has a candidate record
    result = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
    candidate = result.scalar_one_or_none()
    
    if not candidate:
        # Create a basic candidate record if missing
        candidate = Candidate(
            user_id=current_user.id,
            full_name=current_user.full_name,
            email=current_user.email,
            phone=current_user.phone
        )
        db.add(candidate)
        await db.flush()
    
    # RESUME REQUIRED: If candidate has no resume uploaded → 400
    if not candidate.resume_path:
        raise HTTPException(status_code=400, detail="Please upload your resume before applying")

    # DUPLICATE CHECK: If candidate already applied to same job → 400
    dup_result = await db.execute(
        select(Application)
        .where(and_(Application.candidate_id == candidate.id, Application.job_id == job_id))
    )
    if dup_result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You have already applied to this position")

    # JOB CLOSED CHECK: If job status != "open" → 400
    job_result = await db.execute(select(Job).where(Job.id == job_id))
    job = job_result.scalar_one_or_none()
    if not job or job.status != "open":
        raise HTTPException(status_code=400, detail="This position is no longer accepting applications")

    # MAX APPLICATIONS: If candidate has more than 10 active applications → 400
    active_apps_count = (await db.execute(
        select(func.count(Application.id))
        .where(and_(Application.candidate_id == candidate.id, Application.status.in_(['applied', 'reviewing', 'accepted'])))
    )).scalar()
    if active_apps_count >= 10:
        raise HTTPException(status_code=400, detail="You have reached the maximum of 10 active applications")
    
    application = Application(
        candidate_id=candidate.id,
        job_id=job_id,
        status="applied"
    )
    db.add(application)
    
    # Trigger AI Scoring
    try:
        from app.services.ai_service import score_candidate
        # We need the job description for scoring
        if job.description and candidate.resume_text:
            score_res = await score_candidate(candidate.resume_text, job.description)
            candidate.ai_score = float(score_res.get("score", 0))
    except Exception as e:
        from app.utils import logger
        logger.error(f"Failed to score candidate on apply: {e}")

    # Notify HR (whoever created the job)
    await notify(
        db,
        user_id=job.created_by,
        title="New application",
        message=f"New application for '{job.title}' from {candidate.full_name}"
    )
    
    await db.commit()
    return {"message": "Application submitted successfully", "application_id": application.id}

@router.get("/my")
@router.get("/candidate/applications")
async def get_my_applications(
    db: AsyncSession = Depends(get_db), 
    current_user: User = Depends(require_role(["candidate"]))
):
    """Returns current user's applications with job details."""
    result = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
    candidate = result.scalar_one_or_none()
    
    if not candidate:
        return []
    
    query = (
        select(Application, Job)
        .join(Job, Application.job_id == Job.id)
        .where(Application.candidate_id == candidate.id)
    )
    result = await db.execute(query)
    
    apps = []
    for app, job in result:
        apps.append({
            "id": app.id,
            "status": app.status,
            "applied_at": app.applied_at,
            "job": {
                "id": job.id,
                "title": job.title,
                "department": job.department,
                "location": job.location
            }
        })
    return apps

@router.get("/all", dependencies=[Depends(require_role(["hr", "admin"]))])
async def list_all_applications(
    status: Optional[str] = None,
    job_id: Optional[int] = None,
    page: int = 1,
    limit: int = 10,
    db: AsyncSession = Depends(get_db)
):
    """Returns all applications with candidate + job details (hr/admin only)."""
    query = (
        select(Application, Candidate, Job)
        .join(Candidate, Application.candidate_id == Candidate.id)
        .join(Job, Application.job_id == Job.id)
    )
    
    if status:
        query = query.where(Application.status == status)
    if job_id:
        query = query.where(Application.job_id == job_id)
        
    query = query.offset((page - 1) * limit).limit(limit)
    result = await db.execute(query)
    
    apps = []
    for app, cand, job in result:
        apps.append({
            "id": app.id,
            "status": app.status,
            "applied_at": app.applied_at,
            "candidate": {
                "id": cand.id, 
                "full_name": cand.full_name, 
                "email": cand.email,
                "ai_score": cand.ai_score
            },
            "job": {"id": job.id, "title": job.title}
        })
    return apps

@router.put("/{app_id}/status", dependencies=[Depends(require_role(["hr", "admin"]))])
async def update_application_status(
    app_id: int, 
    status: str, 
    db: AsyncSession = Depends(get_db)
):
    """Updates application status: applied/reviewing/accepted/rejected."""
    query = (
        select(Application, Job, Candidate)
        .join(Job, Application.job_id == Job.id)
        .join(Candidate, Application.candidate_id == Candidate.id)
        .where(Application.id == app_id)
    )
    result = await db.execute(query)
    record = result.first()
    
    if not record:
        raise HTTPException(status_code=404, detail="Application not found")
    
    app, job, candidate = record
    app.status = status
    
    # Create notification for candidate
    await notify(
        db,
        user_id=candidate.user_id,
        title="Application Status Updated",
        message=f"The status of your application for '{job.title}' has been updated to {status}."
    )
    await db.commit()
    
    return {"message": "Application status updated"}
