#!/usr/bin/env python3
"""Fix/create test users with proper async password hashing"""

import sys
import asyncio
sys.path.insert(0, '.')

async def main():
    from app.database import async_engine, Base, AsyncSessionLocal
    from app.models import User, Job, Candidate, Application, Interview
    from sqlalchemy import select, delete
    from app.core.security import get_password_hash
    from datetime import datetime, timedelta
    
    print("Dropping and recreating all tables for fresh schema...")
    async with async_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    
    async with AsyncSessionLocal() as db:
        # Create fresh users
        print("Creating users...")
        users = [
            {"full_name": "System Admin",    "email": "admin@hr.com",     "role": "admin",     "password": "Admin@123"},
            {"full_name": "HR Manager",      "email": "hr@hr.com",        "role": "hr",        "password": "Test@123"},
            {"full_name": "Test Candidate",  "email": "candidate@hr.com", "role": "candidate", "password": "Test@123"},
            {"full_name": "Test Employee",   "email": "employee@hr.com",  "role": "employee",  "password": "Test@123"},
        ]
        
        user_objs = {}
        for u in users:
            hashed = await get_password_hash(u["password"])
            user = User(
                full_name=u["full_name"],
                email=u["email"],
                hashed_password=hashed,
                role=u["role"],
                is_active=True
            )
            db.add(user)
            user_objs[u["email"]] = user
        
        await db.flush() # Get IDs

        # Create a Job
        print("Creating test job...")
        job = Job(
            title="Senior Fullstack Engineer",
            description="We are seeking an experienced and skilled Software Engineer to join our team. The successful candidate will have at least 5 years of experience in React, Node.js, and PostgreSQL.",
            requirements="5+ years React, Node.js, AWS, Postgres, Typescript.",
            department="Engineering",
            location="Remote",
            salary_range="$120k - $160k",
            created_by=user_objs["admin@hr.com"].id
        )
        db.add(job)

        # Create a Candidate profile for the test candidate
        print("Creating test candidate profile...")
        cand = Candidate(
            user_id=user_objs["candidate@hr.com"].id,
            full_name="Test Candidate",
            email="candidate@hr.com",
            domain="Engineering",
            skills="React, Node.js, Python, PostgreSQL",
            experience_years=6,
            status="pending"
        )
        db.add(cand)

        await db.commit()
        print("\n[OK] All users and test data created successfully!")

if __name__ == "__main__":
    asyncio.run(main())
