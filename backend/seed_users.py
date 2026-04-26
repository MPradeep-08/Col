"""
Seed / reset all test users with known passwords and sample data.
"""
import asyncio, sys, os, json
sys.path.insert(0, os.path.dirname(__file__))

from sqlalchemy import select
from app.database import AsyncSessionLocal, async_engine
from app.models import Base, User, Candidate, Employee, Job, Interview
from app.core.security import get_password_hash
from datetime import datetime

async def main():
    print("Clearing and initializing database...")
    async with async_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        # 1. Create Admin
        admin = User(
            full_name="Super Admin", email="admin@hrportal.com",
            hashed_password=await get_password_hash("Admin@123"),
            role="admin", is_active=True
        )
        db.add(admin)

        # 2. Create HR
        hr = User(
            full_name="HR Manager", email="hr@company.com",
            hashed_password=await get_password_hash("password123"),
            role="hr", is_active=True
        )
        db.add(hr)

        # 3. Create Candidate
        cand_user = User(
            full_name="Test Candidate", email="candidate@hr.com",
            hashed_password=await get_password_hash("password123"),
            role="candidate", is_active=True
        )
        db.add(cand_user)
        await db.flush()

        candidate = Candidate(
            user_id=cand_user.id, full_name=cand_user.full_name, email=cand_user.email,
            status="pending", domain="Software Engineering", skills=json.dumps(["React", "Python"]),
            resume_text="Experienced full stack developer..."
        )
        db.add(candidate)

        # 4. Create Employee
        emp_user = User(
            full_name="Test Employee", email="employee@hr.com",
            hashed_password=await get_password_hash("password123"),
            role="employee", is_active=True
        )
        db.add(emp_user)
        await db.flush()

        employee = Employee(
            user_id=emp_user.id, department="Engineering", position="Software Engineer",
            salary=85000.0, hire_date=datetime.utcnow()
        )
        db.add(employee)

        # 5. Create Job
        job = Job(
            title="Full Stack Developer",
            description="Join our dynamic team building AI-powered HR solutions.",
            requirements="React, FastAPI, PostgreSQL, OpenAI API",
            department="Engineering", location="Remote", salary_range="$80k - $120k",
            status="open", is_active=True, created_by=admin.id
        )
        db.add(job)
        await db.flush()

        # 6. Create Interview
        questions = [
            {"question": "Explain the difference between useMemo and useCallback in React."},
            {"question": "How do you handle authentication in a FastAPI application?"},
            {"question": "What is the role of a vector database in an AI application?"}
        ]
        interview = Interview(
            candidate_id=candidate.id,
            job_id=job.id,
            status="scheduled",
            questions_json=json.dumps(questions),
            created_at=datetime.utcnow(),
            scheduled_at=datetime.utcnow()
        )
        db.add(interview)

        await db.commit()
        print("Database seeded successfully!")

if __name__ == "__main__":
    asyncio.run(main())
