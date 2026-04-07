"""
Data migration script to normalize existing comma-separated skill strings.
"""
import json
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.models import Candidate, Skill

def migrate_data():
    db: Session = SessionLocal()
    try:
        candidates = db.query(Candidate).all()
        for candidate in candidates:
            if candidate.extracted_skills:
                try:
                    # Try to parse as JSON if it was stored as JSON string
                    skills_list = json.loads(candidate.extracted_skills)
                except:
                    # Fallback to comma separation
                    skills_list = [s.strip() for s in candidate.extracted_skills.split(",")]
                
                for skill_name in skills_list:
                    if not skill_name: continue
                    skill = db.query(Skill).filter(Skill.name == skill_name).first()
                    if not skill:
                        skill = Skill(name=skill_name)
                        db.add(skill)
                        db.flush()
                    
                    if skill not in candidate.skills:
                        candidate.skills.append(skill)
        
        db.commit()
        print("Data migration completed successfully.")
    except Exception as e:
        print(f"Data migration failed: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    migrate_data()
