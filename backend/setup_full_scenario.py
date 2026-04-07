import asyncio
from sqlalchemy import text, select
from app.database import async_engine, AsyncSessionLocal
from app.models import User, Job, Candidate, Application, Interview
from app.core.security import get_password_hash
from passlib.context import CryptContext
from datetime import datetime, timedelta, timezone

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def setup_all():
    async with async_engine.begin() as conn:
        # 1. Clean Slate
        tables = ["notifications", "interviews", "applications", "candidates", "employees", "jobs", "users", "audit_logs"]
        for table in tables:
            try:
                await conn.execute(text(f"DELETE FROM {table}"))
            except Exception as e:
                print(f"Skipping {table}: {e}")
        print("Database cleaned.")

    async with AsyncSessionLocal() as db:
        # 2. Create Admin
        admin = User(
            full_name="System Admin",
            email="admin@hr.com",
            hashed_password=pwd_context.hash("admin123!"),
            role="admin",
            is_active=True
        )
        db.add(admin)
        await db.flush()
        print("Admin created: admin@hr.com / admin123!")

        # 3. Create HR
        hr_user = User(
            full_name="HR Manager",
            email="hr@company.com",
            hashed_password=pwd_context.hash("Hr123456!"),
            role="hr",
            is_active=True
        )
        db.add(hr_user)
        await db.flush()
        print("HR created: hr@company.com / Hr123456!")

        # 4. Create Candidate
        cand_user = User(
            full_name="Jane Candidate",
            email="candidate@test.com",
            hashed_password=pwd_context.hash("Can123456!"),
            role="candidate",
            is_active=True,
            phone="1234567890"
        )
        db.add(cand_user)
        await db.flush()
        
        candidate = Candidate(
            user_id=cand_user.id,
            full_name=cand_user.full_name,
            email=cand_user.email,
            phone=cand_user.phone,
            status="pending"
        )
        db.add(candidate)
        await db.flush()
        print("Candidate created: candidate@test.com / Can123456!")

        # 5. Create Job
        job = Job(
            title="Software Engineer",
            description="We are looking for a skilled Software Engineer to join our team. You will work on FastAPI backends and React frontends.",
            requirements="3+ years of experience with Python and JavaScript. Knowledge of SQL and Docker.",
            department="Engineering",
            location="Remote",
            salary_range="80k-120k",
            created_by=hr_user.id,
            status="open"
        )
        db.add(job)
        await db.flush()
        print("Job created: Software Engineer")

        # 6. Create Application
        application = Application(
            candidate_id=candidate.id,
            job_id=job.id,
            status="applied",
            applied_at=datetime.utcnow()
        )
        db.add(application)
        await db.flush()
        print("Application created.")

        # 7. Create Interview
        interview = Interview(
            candidate_id=candidate.id,
            job_id=job.id,
            interviewer_id=hr_user.id,
            scheduled_at=datetime.utcnow() + timedelta(days=1),
            status="scheduled",
            interview_type="virtual",
            duration_minutes=45,
            location="Video Call"
        )
        db.add(interview)
        print("Interview scheduled.")
        
        await db.commit()
        print("--- SETUP COMPLETE ---")

if __name__ == "__main__":
    asyncio.run(setup_all())
