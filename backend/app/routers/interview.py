from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.database import get_db
from app.models import Interview, Candidate, Job, AuditLog, Application, User
from app.dependencies import get_current_user, require_role
from app.schemas import InterviewCreate, InterviewResponse
from app.services.ai_service import ai_generate_questions, ai_evaluate_interview
from typing import List, Optional
from html import escape
import json
from datetime import datetime
from app.utils import logger

router = APIRouter(prefix="/interview", tags=["interview"])

@router.get("/interviews", response_model=List[InterviewResponse])
async def list_all_interviews(
    current_user = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Returns all interviews for HR/Admin."""
    result = await db.execute(
        select(Interview).options(
            selectinload(Interview.candidate),
            selectinload(Interview.job)
        ).order_by(Interview.scheduled_at.desc())
    )
    return result.scalars().all()

@router.post("/schedule")
async def schedule_interview_admin(
    payload: InterviewCreate,
    current_user = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Schedules an interview and generates AI questions."""
    candidate = await db.get(Candidate, payload.candidate_id)
    job = await db.get(Job, payload.job_id) if payload.job_id else None

    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    resume_data = {"skills": json.loads(candidate.skills) if candidate.skills else [], "domain": candidate.domain}
    job_data = {"title": job.title, "requirements": job.requirements} if job else {"title": "General", "requirements": ""}

    questions = await ai_generate_questions(resume_data, job_data)

    interview = Interview(
        application_id=None,
        candidate_id=payload.candidate_id,
        job_id=payload.job_id,
        scheduled_at=payload.scheduled_at,
        status="scheduled",
        questions_json=json.dumps(questions)
    )

    if payload.job_id and candidate:
        app_res = await db.execute(
            select(Application).where(
                Application.candidate_id == candidate.id,
                Application.job_id == payload.job_id
            )
        )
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
    current_user = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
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
    payload: dict,
    current_user = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Manually triggers/updates AI evaluation for an interview."""
    interview = await db.get(Interview, id)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    answers = payload.get("answers", json.loads(interview.answers_json) if interview.answers_json else [])
    # Escape all answer strings to prevent XSS
    if isinstance(answers, list):
        answers = [escape(str(a)) if a else a for a in answers]
    questions = json.loads(interview.questions_json) if interview.questions_json else []

    eval_data = await ai_evaluate_interview(questions, answers)

    interview.ai_feedback = eval_data.get("feedback", "")
    interview.score = float(eval_data.get("score", 0.0))
    interview.status = "completed"
    await db.commit()
    return {"message": "Evaluation successful", "score": interview.score}

@router.get("/questions/{candidate_id}")
async def get_candidate_questions(
    candidate_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["candidate", "admin", "hr"]))
):
    """Returns interview questions for a specific candidate."""
    if current_user.role == "candidate":
        # Must verify this candidate belongs to the current user
        candidate = await db.get(Candidate, candidate_id)
        if not candidate or candidate.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="Access denied to this interview")
    
    stmt = select(Interview).where(Interview.candidate_id == candidate_id).order_by(Interview.created_at.desc())
    result = await db.execute(stmt)
    interview = result.scalars().first()
    
    if not interview:
        return {"ai_available": False, "message": "No interview has been scheduled for you yet."}
    
    questions = json.loads(interview.questions_json) if interview.questions_json else []
    # If it was stored as a dict in the old format, extract the list
    if isinstance(questions, dict) and "questions" in questions:
        questions = questions["questions"]
        
    return {
        "interview_id": interview.id,
        "questions": questions,
        "difficulty": "Medium",
        "ai_available": True if questions else False
    }

@router.post("/submit")
async def submit_interview_answers(
    payload: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["candidate", "admin", "hr"]))
):
    """Submits interview answers and triggers AI evaluation."""
    interview_id = payload.get("interview_id")
    answers_dict = payload.get("answers_dict", {})
    
    interview = await db.get(Interview, interview_id)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
        
    if current_user.role == "candidate":
        candidate = await db.get(Candidate, interview.candidate_id)
        if not candidate or candidate.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="You can only submit your own interview")
            
    if interview.status == "completed":
        raise HTTPException(status_code=400, detail="Interview already submitted")
        
    # Standardize answers to a list matching the questions order
    questions_data = json.loads(interview.questions_json) if interview.questions_json else []
    if isinstance(questions_data, dict) and "questions" in questions_data:
        questions = questions_data["questions"]
    else:
        questions = questions_data
        
    answers_list = []
    for q in questions:
        # Support both 'question' and 'question_text' keys, and strip whitespace for robust matching
        q_text = (q.get("question") or q.get("question_text") if isinstance(q, dict) else q)
        if q_text: q_text = q_text.strip()
        
        # Try to find the answer in the dict using stripped keys
        ans = ""
        for k, v in answers_dict.items():
            if k and k.strip() == q_text:
                ans = v
                break
        answers_list.append(ans)

    # Save raw answers
    interview.answers_json = json.dumps(answers_list)
    
    # Trigger AI Evaluation
    eval_data = await ai_evaluate_interview(questions, answers_list)
    
    interview.ai_feedback = eval_data.get("feedback", "")
    
    raw_score = eval_data.get("score", 0.0)
    try:
        if isinstance(raw_score, str):
            raw_score = raw_score.replace("%", "").split("/")[0].strip()
        interview.score = float(raw_score)
    except (ValueError, TypeError):
        interview.score = 0.0
        
    interview.status = "completed"
    
    await db.commit()
    
    return {
        "ai_score": interview.score,
        "confidence": eval_data.get("confidence", "High"),
        "result": "Selected" if interview.score > 70 else "Waitlist",
        "explanation": interview.ai_feedback,
        "missing_skills": eval_data.get("missing_skills", [])
    }
