import asyncio
import sys
import os
sys.path.insert(0, os.path.abspath('.'))

from app.database import AsyncSessionLocal
from app.models import User, Candidate, Application, Interview, Job
from sqlalchemy import select
from datetime import datetime, timedelta
import json

async def schedule_interview():
    async with AsyncSessionLocal() as db:
        # Find candidate user
        res = await db.execute(select(User).where(User.email == 'e2e_tester_manual@example.com'))
        user = res.scalar_one_or_none()
        if not user:
            print("User not found")
            return
            
        res = await db.execute(select(Candidate).where(Candidate.user_id == user.id))
        candidate = res.scalar_one_or_none()
        if not candidate:
            print("Candidate profile not found")
            return

        # Find their application
        res = await db.execute(select(Application).where(Application.candidate_id == candidate.id))
        app = res.scalar_one_or_none()
        if not app:
            print("No application found for candidate")
            return

        # Check if interview already exists
        res = await db.execute(select(Interview).where(Interview.candidate_id == candidate.id))
        existing_interview = res.scalar_one_or_none()
        
        if existing_interview:
            print("Interview already exists. Updating status to scheduled...")
            existing_interview.status = "scheduled"
            await db.commit()
            return
            
        # Create an AI mock interview
        print("Scheduling AI mock interview...")
        
        # Hardcode some questions for demo
        mock_questions = [
            {"question": "Can you walk me through your background and experience?"},
            {"question": "How do you handle difficult technical challenges?"},
            {"question": "Why are you interested in this position?"}
        ]
        
        interview = Interview(
            application_id=app.id,
            candidate_id=candidate.id,
            job_id=app.job_id,
            scheduled_at=datetime.utcnow() + timedelta(minutes=5),
            status="scheduled",
            questions_json=json.dumps(mock_questions)
        )
        
        db.add(interview)
        await db.commit()
        print("Successfully scheduled interview!")

if __name__ == "__main__":
    asyncio.run(schedule_interview())
