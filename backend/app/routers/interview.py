from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import Interview, Candidate, Job, AuditLog, Application
from app.core.security import get_current_user, require_role
from app.schemas import InterviewCreate, InterviewResponse
from app.services.ai_service import ai_generate_questions, ai_evaluate_interview
from typing import List
import json
from datetime import datetime
from app.utils import logger

router = APIRouter(prefix="/interview", tags=["interview"])

@router.get("/interviews", response_model=List[InterviewResponse])
async def list_all_interviews(
    db: AsyncSession = Depends(require_role("hr", "admin"))
):
    """Returns all interviews for HR/Admin."""
    result = await db.execute(select(Interview))
    return result.scalars().all()

@router.post("/schedule")
async def schedule_interview_admin(
    payload: InterviewCreate,
    db: AsyncSession = Depends(require_role("hr", "admin"))
):
    """Schedules an interview and generates AI questions."""
    # 1. Fetch Candidate & Job
    candidate = await db.get(Candidate, payload.candidate_id)
    job = await db.get(Job, payload.job_id)
    
    if not candidate or not job:
        raise HTTPException(status_code=404, detail="Candidate or Job not found")

    # 2. AI Generate Questions
    # Use candidate skills and job requirements for better questions
    resume_data = {"skills": json.loads(candidate.skills) if candidate.skills else [], "domain": candidate.domain}
    job_data = {"title": job.title, "requirements": job.requirements}
    
    questions = await ai_generate_questions(resume_data, job_data)
    
    # 3. Create Interview
    interview = Interview(
        application_id=None, # Should really link to application if possible
        candidate_id=payload.candidate_id,
        job_id=payload.job_id,
        scheduled_at=payload.scheduled_at,
        status="scheduled",
        questions_json=json.dumps(questions)
    )
    
    # Link to application if exists
    app_res = await db.execute(select(Application).where(Application.candidate_id == candidate.id, Application.job_id == job.id))
    app = app_res.scalar_one_or_none()
    if app:
        interview.application_id = app.id

    db.add(interview)
    await db.commit()
    await db.refresh(interview)
    
    return {"message": "Interview scheduled", "id": interview.id, "questions": questions}

@router.get("/{id}/questions")
async def get_interview_questions_admin(
    id: int,
    db: AsyncSession = Depends(require_role("hr", "admin"))
):
    """Returns questions for a specific interview."""
    interview = await db.get(Interview, id)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
        
    return {
        "id": interview.id,
        "questions": json.loads(interview.questions_json) if interview.questions_json else []
    }

@router.post("/{id}/evaluate")
async def manual_evaluate_interview_admin(
    id: int,
    payload: dict, # { "answers": ["ans1", "ans2"...] }
    db: AsyncSession = Depends(require_role("hr", "admin"))
):
    """Manually triggers/updates AI evaluation for an interview."""
    interview = await db.get(Interview, id)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
        
    answers = payload.get("answers", json.loads(interview.answers_json) if interview.answers_json else [])
    questions = json.loads(interview.questions_json) if interview.questions_json else []
    
    eval_data = await ai_evaluate_interview(questions, answers)
    
    interview.ai_feedback = eval_data.get("feedback", "")
    interview.score = float(eval_data.get("score", 0.0))
    interview.status = "completed"
    
    await db.commit()
    return {"message": "Evaluation successful", "score": interview.score}
