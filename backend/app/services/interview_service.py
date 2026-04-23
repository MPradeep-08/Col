import json
from sqlalchemy.orm import Session
from app.repositories.interview_repo import InterviewRepository
from app.services.ai_service import ai_generate_interview, ai_evaluate_interview
from app.exceptions import ResourceNotFoundError
from app.utils import logger

class InterviewService:
    def __init__(self, db: Session):
        self.repo = InterviewRepository(db)

    async def get_or_generate_questions(self, candidate_id: int, domain: str, skills: list):
        interview = self.repo.get_interview_by_candidate_id(candidate_id)
        if interview and interview.questions_json:
            return {"interview_id": interview.id, "questions": json.loads(interview.questions_json)}

        difficulty = "Basic"
        if len(skills) >= 10: difficulty = "Hard"
        elif len(skills) >= 5: difficulty = "Medium"

        generated_questions = await ai_generate_interview(domain, skills, difficulty)
        
        if not interview:
            interview = self.repo.create_interview(candidate_id, json.dumps(generated_questions), difficulty)
        else:
            interview = self.repo.update_interview(interview.id, questions_json=json.dumps(generated_questions), difficulty_level=difficulty)
            
        return {"interview_id": interview.id, "questions": generated_questions, "difficulty": difficulty}

    async def evaluate_submission(self, interview_id: int, answers_dict: dict, extracted_skills: list):
        interview = self.repo.get_interview_by_id(interview_id)
        if not interview:
            raise ResourceNotFoundError("Interview session not found")

        questions = json.loads(interview.questions_json) if interview.questions_json else []
        qa_pairs = [{"question": q.get("question", ""), "answer": answers_dict.get(q.get("question", ""), "")} for q in questions]

        eval_data = await ai_evaluate_interview(qa_pairs, extracted_skills)
        
        self.repo.update_interview(
            interview_id,
            answers_json=json.dumps(answers_dict),
            score=eval_data.get("score", 0),
            evaluation_report=eval_data.get("evaluation_report", "No report"),
            confidence_level=eval_data.get("confidence_level", "Medium"),
            missing_skills=json.dumps(eval_data.get("missing_skills", []))
        )
        
        logger.info(f"AI Evaluation completed for Interview ID: {interview_id}")
        return eval_data
