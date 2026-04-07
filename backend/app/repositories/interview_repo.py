from sqlalchemy.orm import Session, joinedload
from app.models import Interview, Candidate, User

class InterviewRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_interview_by_candidate_id(self, candidate_id: int):
        return self.db.query(Interview).filter(Interview.candidate_id == candidate_id).first()

    def get_interview_by_id(self, interview_id: int):
        return self.db.query(Interview).filter(Interview.id == interview_id).first()

    def create_interview(self, candidate_id: int, questions_json: str, difficulty: str):
        interview = Interview(candidate_id=candidate_id, questions_json=questions_json, difficulty_level=difficulty)
        self.db.add(interview)
        self.db.commit()
        self.db.refresh(interview)
        return interview

    def update_interview(self, interview_id: int, **kwargs):
        interview = self.get_interview_by_id(interview_id)
        if interview:
            for key, value in kwargs.items():
                setattr(interview, key, value)
            self.db.commit()
            self.db.refresh(interview)
        return interview

    def get_rankings(self):
        # Optimization: joinedload to prevent N+1 queries for User, Candidate and Job
        return (self.db.query(Interview)
                .options(joinedload(Interview.candidate).joinedload(Candidate.user),
                         joinedload(Interview.candidate).joinedload(Candidate.job))
                .order_by(Interview.score.desc())
                .all())
