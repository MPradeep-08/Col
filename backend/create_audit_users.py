#!/usr/bin/env python3
"""Create test users for exhaustive audit"""

import asyncio
import sys
sys.path.insert(0, 'C:\\Users\\ELCOT\\Desktop\\HR\\backend')

from app.database import AsyncSessionLocal, engine
from app.models import User
from sqlalchemy import select
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def create_users():
    async with AsyncSessionLocal() as session:
        users = [
            {"email": "admin@hr.com", "password": "admin123", "full_name": "Admin User", "role": "admin", "is_active": True},
            {"email": "hr@hr.com", "password": "hr123", "full_name": "HR Manager", "role": "hr", "is_active": True},
            {"email": "candidate@test.com", "password": "candidate123", "full_name": "Test Candidate", "role": "candidate", "is_active": True},
            {"email": "employee@company.com", "password": "employee123", "full_name": "Test Employee", "role": "employee", "is_active": True},
        ]
        
        created = 0
        for user_data in users:
            # Check if user exists
            result = await session.execute(select(User).where(User.email == user_data["email"]))
            existing = result.scalar_one_or_none()
            
            if existing:
                print(f"User {user_data['email']} already exists")
                continue
                
            # Create new user
            new_user = User(
                email=user_data["email"],
                hashed_password=pwd_context.hash(user_data["password"]),
                full_name=user_data["full_name"],
                role=user_data["role"],
                is_active=user_data["is_active"]
            )
            session.add(new_user)
            created += 1
            print(f"Created {user_data['role']}: {user_data['email']}")
            
        await session.commit()
        print(f"\n✅ Created {created} test users")

if __name__ == "__main__":
    asyncio.run(create_users())
