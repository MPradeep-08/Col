from sqlalchemy.orm import Session
from app.models import Candidate, Job

class CandidateRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_job_by_id(self, job_id: int):
        return self.db.query(Job).filter(Job.id == job_id).first()

    def get_candidate_by_id(self, candidate_id: int):
        return self.db.query(Candidate).filter(Candidate.id == candidate_id).first()

    def get_candidate_by_user_job(self, user_id: int, job_id: int):
        return self.db.query(Candidate).filter(Candidate.user_id == user_id, Candidate.job_id == job_id).first()

    def create_candidate(self, user_id: int, job_id: int, resume_path: str):
        candidate = Candidate(user_id=user_id, job_id=job_id, resume_path=resume_path, status="Processing")
        self.db.add(candidate)
        self.db.commit()
        self.db.refresh(candidate)
        return candidate

    def update_candidate(self, candidate_id: int, **kwargs):
        candidate = self.get_candidate_by_id(candidate_id)
        if candidate:
            for key, value in kwargs.items():
                setattr(candidate, key, value)
            self.db.commit()
            self.db.refresh(candidate)
        return candidate

    def get_all_with_users(self):
        from sqlalchemy.orm import joinedload
        return self.db.query(Candidate).options(
            joinedload(Candidate.user),
            joinedload(Candidate.job)
        ).all()

    def sync_skills(self, candidate_id: int, skill_names: list[str]):
        from app.models import Skill
        candidate = self.get_candidate_by_id(candidate_id)
        if not candidate:
            return

        # Clear existing skills association
        candidate.skills = []
        
        for name in skill_names:
            name = name.strip()
            if not name: continue
            
            # Get or create skill
            skill = self.db.query(Skill).filter(Skill.name == name).first()
            if not skill:
                skill = Skill(name=name)
                self.db.add(skill)
                self.db.flush()
            
            candidate.skills.append(skill)
        
        self.db.commit()
