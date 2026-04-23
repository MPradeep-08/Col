#!/usr/bin/env python3
"""
Create test users for the HR system
"""
import asyncio
from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models import User
from app.core.security import get_password_hash

async def create_test_users():
    """Create test users if they don't exist"""
    
    test_users = [
        {
            "email": "admin@hr.com",
            "password": "admin123",
            "full_name": "System Admin",
            "role": "admin"
        },
        {
            "email": "hr@hr.com",
            "password": "hr123",
            "full_name": "HR Manager",
            "role": "hr"
        },
        {
            "email": "employee@hr.com",
            "password": "Emp123456!",
            "full_name": "John Employee",
            "role": "employee"
        },
        {
            "email": "candidate@test.com",
            "password": "candidate123",
            "full_name": "Jane Candidate",
            "role": "candidate"
        }
    ]
    
    async with AsyncSessionLocal() as db:
        for user_data in test_users:
            # Check if user exists
            result = await db.execute(select(User).where(User.email == user_data["email"]))
            existing_user = result.scalar_one_or_none()
            
            if not existing_user:
                print(f"Creating user: {user_data['email']}")
                hashed_password = await get_password_hash(user_data["password"])
                user = User(
                    full_name=user_data["full_name"],
                    email=user_data["email"],
                    hashed_password=hashed_password,
                    role=user_data["role"],
                    is_active=True
                )
                db.add(user)
            else:
                print(f"User already exists: {user_data['email']}")
        
        await db.commit()
        print("Test users creation completed!")

if __name__ == "__main__":
    asyncio.run(create_test_users())
