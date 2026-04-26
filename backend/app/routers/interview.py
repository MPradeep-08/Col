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

@router.get("/v2/{interview_id}/questions")
async def get_candidate_questions_v2(
    interview_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["candidate", "admin", "hr"]))
):
    """Returns interview questions for a specific interview ID."""
    interview = await db.get(Interview, interview_id)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
        
    if current_user.role == "candidate":
        # Candidate must own this interview
        candidate = await db.get(Candidate, interview.candidate_id)
        if not candidate or candidate.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="Access denied to this interview")
    
    questions = json.loads(interview.questions_json) if interview.questions_json else []
    if isinstance(questions, dict) and "questions" in questions:
        questions = questions["questions"]
        
    return {
        "interview_id": interview.id,
        "questions": questions,
        "difficulty": interview.difficulty_level or "Medium",
        "ai_available": True if questions else False,
        "status": interview.status,
        "score": interview.score,
        "ai_feedback": interview.ai_feedback
    }

@router.get("/questions/{candidate_id}")
async def get_candidate_questions(
    candidate_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["candidate", "admin", "hr"]))
):
    """Returns interview questions for a specific candidate (Legacy - picks latest)."""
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
    if isinstance(questions, dict) and "questions" in questions:
        questions = questions["questions"]
        
    return {
        "interview_id": interview.id,
        "questions": questions,
        "difficulty": "Medium",
        "ai_available": True if questions else False,
        "status": interview.status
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

    # Guard: interview_id must be provided and a positive integer
    if not interview_id or not isinstance(interview_id, int) or interview_id <= 0:
        raise HTTPException(status_code=400, detail="A valid interview_id is required")

    # Guard: answers must be a non-empty dict
    if not answers_dict or not isinstance(answers_dict, dict):
        raise HTTPException(status_code=400, detail="Answers cannot be empty")

    interview = await db.get(Interview, interview_id)
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    if current_user.role == "candidate":
        candidate = await db.get(Candidate, interview.candidate_id)
        if not candidate or candidate.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="You can only submit your own interview")

    if interview.status == "completed":
        raise HTTPException(status_code=400, detail="Interview already submitted")

    # Guard: interview must have questions loaded
    questions_data = json.loads(interview.questions_json) if interview.questions_json else []
    if isinstance(questions_data, dict) and "questions" in questions_data:
        questions = questions_data["questions"]
    else:
        questions = questions_data

    if not questions:
        raise HTTPException(status_code=400, detail="This interview has no questions. Contact HR to regenerate questions.")

    answers_list = []
    for q in questions:
        # Support both 'question' and 'question_text' keys, and strip whitespace for robust matching
        q_text = (q.get("question") or q.get("question_text") if isinstance(q, dict) else q)
        if q_text:
            q_text = q_text.strip()

        # Find the answer for this question; sanitize the answer text to prevent XSS/injection
        ans = ""
        for k, v in answers_dict.items():
            if k and k.strip() == q_text:
                # Sanitize: strip HTML tags from answer text
                ans = escape(str(v).strip()) if v else ""
                break
        answers_list.append(ans)

    # Save raw (sanitized) answers
    interview.answers_json = json.dumps(answers_list)

    # Trigger AI Evaluation
    eval_data = await ai_evaluate_interview(questions, answers_list)
    interview.ai_feedback = eval_data.get("feedback", eval_data.get("Explanation", ""))

    # Robust score extraction (handle casing and string formats)
    raw_score = eval_data.get("score", eval_data.get("Score", eval_data.get("rating", 0.0)))
    try:
        if isinstance(raw_score, str):
            # Extract number from strings like "85%" or "85/100"
            import re
            match = re.search(r"(\d+)", raw_score)
            if match:
                raw_score = match.group(1)
        interview.score = max(0.0, min(100.0, float(raw_score)))
    except (ValueError, TypeError):
        interview.score = 0.0

    interview.status = "completed"
    
    # Automatically progress candidate and application status to 'interviewed'
    candidate = await db.get(Candidate, interview.candidate_id)
    if candidate and candidate.status != "hired":
        candidate.status = "interviewed"
    
    if interview.application_id:
        application = await db.get(Application, interview.application_id)
        if application and application.status in ["applied", "reviewing"]:
            application.status = "interviewed"

    await db.commit()

    return {
        "ai_score": interview.score,
        "confidence": eval_data.get("confidence", "High"),
        "result": "Selected" if interview.score > 70 else "Waitlist",
        "explanation": interview.ai_feedback,
        "missing_skills": eval_data.get("missing_skills", [])
    }
