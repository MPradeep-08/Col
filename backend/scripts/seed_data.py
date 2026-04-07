import asyncio
import os
import sys
from datetime import datetime, date

# Add the backend directory to sys.path
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from dotenv import load_dotenv
load_dotenv()

from app.database import AsyncSessionLocal, init_db
from app.models import User, Job, Candidate, Employee, Notification
from app.core.security import get_password_hash

async def seed():
    print("Starting data seeding...")
    await init_db()
    
    async with AsyncSessionLocal() as db:
        # Check if users already exist to avoid duplicates
        from sqlalchemy import select
        result = await db.execute(select(User).where(User.email == "hr@company.com"))
        if result.scalar_one_or_none():
            print("Seed data already exists. Skipping...")
            return

        # Create HR user
        hr = User(
            full_name="Sarah HR", 
            email="hr@company.com", 
            hashed_password=get_password_hash("password123"), 
            role="hr", 
            is_active=True
        )
        db.add(hr)

        # Create candidate user
        cand_user = User(
            full_name="John Doe", 
            email="john@example.com", 
            hashed_password=get_password_hash("password123"), 
            role="candidate", 
            is_active=True
        )
        db.add(cand_user)

        # Create employee user
        emp_user = User(
            full_name="Jane Smith", 
            email="jane@company.com", 
            hashed_password=get_password_hash("password123"), 
            role="employee", 
            is_active=True
        )
        db.add(emp_user)

        await db.commit()
        await db.refresh(hr)
        await db.refresh(cand_user)
        await db.refresh(emp_user)

        # Create jobs
        jobs = [ 
            Job(title="Senior Python Developer", description="Build scalable APIs", 
                requirements="5+ years Python, FastAPI", department="Engineering", 
                location="Remote", salary_range="80k-120k", 
                status="open", created_by=hr.id), 
            Job(title="React Frontend Developer", description="Build modern UIs", 
                requirements="3+ years React", department="Engineering", 
                location="Hybrid", salary_range="60k-90k", 
                status="open", created_by=hr.id), 
            Job(title="HR Manager", description="Manage HR operations", 
                requirements="5+ years HR experience", department="HR", 
                location="On-site", salary_range="50k-70k", 
                status="open", created_by=hr.id), 
        ] 
        for j in jobs: 
            db.add(j) 

        # Create candidate profile 
        candidate = Candidate(
            user_id=cand_user.id, 
            full_name="John Doe", 
            email="john@example.com", 
            phone="9876543210", 
            status="pending", 
            ai_score=75
        ) 
        db.add(candidate) 

        # Create employee profile 
        employee = Employee(
            user_id=emp_user.id, 
            department="Engineering", 
            position="Software Engineer", 
            hire_date=date(2024, 1, 15), 
            salary=75000, 
            status="active"
        ) 
        db.add(employee) 

        # Create notifications 
        notifs = [ 
            Notification(user_id=hr.id, title="Welcome!", message="Welcome to HR Platform"), 
            Notification(user_id=hr.id, title="New Application", message="John Doe applied for Python Developer"), 
        ] 
        for n in notifs: 
            db.add(n) 

        await db.commit() 
        print("Seed data created successfully!") 
        print("HR login: hr@company.com / password123") 
        print("Candidate login: john@example.com / password123") 
        print("Employee login: jane@company.com / password123") 

if __name__ == "__main__":
    asyncio.run(seed())
