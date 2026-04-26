from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import joinedload
from app.database import get_db
from app.models import Candidate, User, Application, Job, Interview, AuditLog
from app.dependencies import get_current_user, require_role
from app.schemas import CandidateResponse, CandidateProfileUpdate, ApplicationResponse, JobResponse
from app.services.storage_service import upload_file
from app.resume_parser import parse_resume
from app.services.ai_service import ai_score_resume, ai_evaluate_interview
from typing import List
import os
import uuid
import json
from datetime import datetime
from app.utils import logger

router = APIRouter(prefix="/candidate", tags=["candidate"])

@router.get("/dashboard")
async def get_candidate_dashboard(
    current_user: User = Depends(require_role(["candidate", "admin", "hr"])),
    db: AsyncSession = Depends(get_db)
):
    """Returns candidate dashboard statistics."""
    result = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
    candidate = result.scalar_one_or_none()
    
    # Get applications count
    if candidate:
        apps_result = await db.execute(
            select(Application).options(joinedload(Application.job))
            .where(Application.candidate_id == candidate.id)
        )
        applications = apps_result.scalars().all()
    else:
        applications = []
    
    # Safely parse skills JSON
    try:
        skills = json.loads(candidate.skills) if candidate and candidate.skills else []
    except json.JSONDecodeError:
        skills = []

    # Calculate real profile completion percentage
    # Note: resume_text is required for job applications, not just resume_path
    completion = 0
    if candidate:
        if candidate.full_name: completion += 20
        if candidate.email: completion += 20
        if candidate.phone: completion += 20
        if candidate.resume_text: completion += 40  # resume_text is required for job applications
    
    return {
        "candidate": {
            "id": candidate.id if candidate else None,
            "status": candidate.status if candidate else "pending",
            "skills": skills,
            "full_name": candidate.full_name if candidate else None,
            "email": candidate.email if candidate else None,
            "phone": candidate.phone if candidate else None,
            "has_resume": bool(candidate and candidate.resume_path),
            "has_resume_text": bool(candidate and candidate.resume_text)  # Required for job applications
        } if candidate else None,
        "stats": {
            "total_applications": len(applications),
            "interviews_scheduled": 0,
            "profile_completion": completion
        },
        "recent_applications": [
            {"id": app.id, "job_title": "Job Application", "status": app.status, "applied_at": app.created_at.isoformat() if hasattr(app, 'created_at') else None}
            for app in applications[:5]
        ],
        "upcoming_interviews": []
    }

@router.get("/applications")
async def get_candidate_applications(
    current_user: User = Depends(require_role(["candidate", "admin", "hr"])),
    db: AsyncSession = Depends(get_db)
):
    """Returns candidate's job applications."""
    result = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
    candidate = result.scalar_one_or_none()
    
    if not candidate:
        return []
    
    apps_result = await db.execute(
        select(Application, Job).join(Job, Application.job_id == Job.id)
        .where(Application.candidate_id == candidate.id)
    )
    applications = apps_result.all()
    
    return [
        {
            "id": app.Application.id,
            "job_title": app.Job.title,
            "job_id": app.Job.id,
            "status": app.Application.status,
            "applied_at": app.Application.created_at.isoformat() if hasattr(app.Application, 'created_at') else None,
            "updated_at": app.Application.updated_at.isoformat() if hasattr(app.Application, 'updated_at') else None
        }
        for app in applications
    ]

@router.get("/my-interviews")
async def get_candidate_interviews(
    current_user: User = Depends(require_role(["candidate", "admin", "hr"])),
    db: AsyncSession = Depends(get_db)
):
    """Returns candidate's scheduled interviews with job and interviewer details."""
    result = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
    candidate = result.scalar_one_or_none()
    
    if not candidate:
        return []
    
    # Use LEFT OUTER JOIN so interviews without a linked job still appear
    interviews_result = await db.execute(
        select(Interview, Job, User)
        .outerjoin(Job, Interview.job_id == Job.id)
        .outerjoin(User, Interview.interviewer_id == User.id)
        .where(Interview.candidate_id == candidate.id)
        .order_by(Interview.scheduled_at.desc())
    )
    rows = interviews_result.all()

    # De-duplicate: one row per interview ID (outerjoin can multiply rows)
    seen = set()
    output = []
    for row in rows:
        interview, job, interviewer = row
        if interview.id in seen:
            continue
        seen.add(interview.id)
        output.append({
            "id": interview.id,
            "candidate_id": interview.candidate_id,
            "scheduled_at": interview.scheduled_at.isoformat() if interview.scheduled_at else None,
            "status": interview.status,
            "score": interview.score,
            "interviewer": interviewer.full_name if interviewer else None,
            "job": {
                "id": job.id,
                "title": job.title
            } if job else None
        })
    return output

@router.get("/profile", response_model=CandidateResponse)
async def get_candidate_profile(
    current_user: User = Depends(get_current_user), 
    db: AsyncSession = Depends(get_db)
):
    """Returns candidate profile, creating one if empty."""
    result = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
    candidate = result.scalar_one_or_none()
    
    if not candidate:
        candidate = Candidate(
            user_id=current_user.id,
            full_name=current_user.full_name,
            email=current_user.email,
            status="pending"
        )
        db.add(candidate)
        await db.commit()
        await db.refresh(candidate)
    
    return candidate

@router.put("/profile", response_model=CandidateResponse)
async def update_candidate_profile(
    profile_update: CandidateProfileUpdate,
    current_user: User = Depends(require_role("candidate")),
    db: AsyncSession = Depends(get_db)
):
    """Updates candidate profile information."""
    result = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
    candidate = result.scalar_one_or_none()
    
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate profile not found")
        
    # Update User model if name/email changed
    user = await db.get(User, current_user.id)
    if profile_update.full_name:
        user.full_name = profile_update.full_name
        candidate.full_name = profile_update.full_name
    if profile_update.email:
        user.email = profile_update.email
        candidate.email = profile_update.email
    
    # Update Candidate specific fields
    if profile_update.phone:
        candidate.phone = profile_update.phone
        
    await db.commit()
    await db.refresh(candidate)
    return candidate

@router.get("/jobs", response_model=List[JobResponse])
async def list_available_jobs(db: AsyncSession = Depends(get_db)):
    """Lists all active jobs for candidates to apply."""
    result = await db.execute(select(Job).where(Job.is_active == True))
    return result.scalars().all()

@router.post("/upload-resume")
async def upload_candidate_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(require_role("candidate")),
    db: AsyncSession = Depends(get_db)
):
    """Uploads, parses and scores a resume."""
    if not file.filename.lower().endswith((".pdf", ".docx")):
        raise HTTPException(status_code=400, detail="Invalid file type. Only PDF and DOCX allowed.")

    content = await file.read()

    # Guard: reject files larger than 5 MB to prevent memory exhaustion
    MAX_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
    if len(content) > MAX_SIZE_BYTES:
        raise HTTPException(status_code=400, detail="File too large. Maximum allowed size is 5 MB.")

    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty. Please select a valid resume.")
    filename = f"resume_{current_user.id}_{uuid.uuid4().hex[:8]}{os.path.splitext(file.filename)[1]}"
    file_url = await upload_file(content, filename)
    
    if not file_url:
        raise HTTPException(status_code=500, detail="File upload failed")

    parsed_data = await parse_resume(content, file.filename)
    
    result = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
    candidate = result.scalar_one_or_none()
    
    if not candidate:
        candidate = Candidate(user_id=current_user.id, full_name=current_user.full_name, email=current_user.email)
        db.add(candidate)

    candidate.resume_path = file_url
    candidate.resume_text = parsed_data.get("text", "")
    candidate.skills = json.dumps(parsed_data.get("skills", []))
    candidate.domain = parsed_data.get("domain", "General")
    candidate.experience_years = int(parsed_data.get("experience_years", 0))
    
    db.add(AuditLog(user_id=current_user.id, action="UPLOAD_RESUME", target_type="candidate", target_id=candidate.id))
    await db.commit()
    
    return {
        "message": "Resume uploaded and analyzed",
        "url": file_url,
        "skills": parsed_data.get("skills", []),
        "summary": parsed_data.get("summary", ""),
        "experience": parsed_data.get("experience", []), # Check if parse_resume returns this
        "domain": parsed_data.get("domain", "General"),
        "ai_available": True
    }

@router.post("/jobs/{job_id}/apply")
async def apply_for_job(
    job_id: int,
    current_user: User = Depends(require_role("candidate")),
    db: AsyncSession = Depends(get_db)
):
    """Applies for a job and triggers AI matching score."""
    c_res = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
    candidate = c_res.scalar_one_or_none()
    if not candidate or not candidate.resume_text:
        raise HTTPException(status_code=400, detail="Please upload your resume first")

    job = await db.get(Job, job_id)
    if not job or not job.is_active:
        raise HTTPException(status_code=404, detail="Job not found or inactive")

    exists = await db.execute(select(Application).where(Application.candidate_id == candidate.id, Application.job_id == job_id))
    if exists.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Already applied for this job")

    # Try AI scoring, but don't fail application if AI is unavailable
    try:
        match_data = await ai_score_resume(candidate.resume_text, job.requirements)
        ai_score = float(match_data.get("score", 0.0))
    except Exception as e:
        from app.utils import logger
        logger.warning(f"AI scoring failed for application: {e}")
        ai_score = 0.0  # Default score if AI fails
    
    application = Application(
        candidate_id=candidate.id,
        job_id=job_id,
        status="applied",
        score=ai_score
    )
    db.add(application)
    await db.commit()
    return {"message": "Application submitted successfully", "match_score": ai_score}

@router.get("/my-applications", response_model=List[ApplicationResponse])
async def get_my_applications(
    current_user: User = Depends(require_role("candidate")),
    db: AsyncSession = Depends(get_db)
):
    """Lists all applications for the current candidate."""
    result = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
    candidate = result.scalar_one_or_none()
    if not candidate: return []
    res = await db.execute(
        select(Application, Job).join(Job, Application.job_id == Job.id)
        .where(Application.candidate_id == candidate.id)
    )
    applications = res.all()
    return [
        {
            "id": app.Application.id,
            "status": app.Application.status,
            "applied_at": app.Application.applied_at,
            "job_id": app.Job.id,
            "job_title": app.Job.title,
            "score": app.Application.score
        }
        for app in applications
    ]

@router.get("/interview/{interview_id}")
async def get_interview_details(
    interview_id: int,
    current_user: User = Depends(require_role("candidate")),
    db: AsyncSession = Depends(get_db)
) :
    """Returns interview questions and info for the candidate."""
    interview = await db.get(Interview, interview_id)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
        
    result = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
    candidate = result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate profile not found")
    if interview.candidate_id != candidate.id:
        raise HTTPException(status_code=403, detail="Not your interview")
        
    return {
        "id": interview.id,
        "status": interview.status,
        "questions": json.loads(interview.questions_json) if interview.questions_json else []
    }

@router.post("/interview/{interview_id}/submit")
async def submit_interview_answers(
    interview_id: int,
    payload: dict, # { "answers": ["ans1", "ans2"...] }
    current_user: User = Depends(require_role("candidate")),
    db: AsyncSession = Depends(get_db)
):
    """Submits answers and triggers AI evaluation."""
    interview = await db.get(Interview, interview_id)
    if not interview or interview.status == "completed":
        raise HTTPException(status_code=400, detail="Interview not available or already submitted")

    answers = payload.get("answers", [])
    # Guard: answers must be a non-empty list
    if not answers or not isinstance(answers, list):
        raise HTTPException(status_code=400, detail="Answers cannot be empty")

    questions = json.loads(interview.questions_json) if interview.questions_json else []
    if not questions:
        raise HTTPException(status_code=400, detail="This interview has no questions. Contact HR.")

    # Sanitize each answer string to prevent XSS before storing
    from html import escape as html_escape
    answers = [html_escape(str(a).strip()) if a else "" for a in answers]

    # AI Evaluation
    eval_data = await ai_evaluate_interview(questions, answers)

    interview.answers_json = json.dumps(answers)
    raw_score = eval_data.get("score", 0.0)
    try:
        interview.score = max(0.0, min(100.0, float(raw_score)))  # Clamp to [0, 100]
    except (TypeError, ValueError):
        interview.score = 0.0
    interview.ai_feedback = eval_data.get("feedback", "")
    interview.status = "completed"
    interview.completed_at = datetime.utcnow()

    await db.commit()
    return {"message": "Interview submitted and evaluated", "score": interview.score}
