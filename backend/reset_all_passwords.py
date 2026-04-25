#!/usr/bin/env python3
"""Reset all test user passwords"""
import asyncio
import sys
sys.path.insert(0, '.')

from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models import User
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=['bcrypt'], deprecated='auto')

async def reset_passwords():
    password_map = {
        "admin@hr.com": "admin123",
        "hr@hr.com": "hr123",
        "employee@hr.com": "employee123",
        "candidate@test.com": "candidate123"
    }
    
    async with AsyncSessionLocal() as db:
        for email, password in password_map.items():
            result = await db.execute(select(User).where(User.email == email))
            user = result.scalar_one_or_none()
            
            if user:
                user.hashed_password = pwd_context.hash(password)
                print(f"✅ Reset password for {email}")
            else:
                print(f"⚠️ User not found: {email}")
        
        await db.commit()
        print("\n✅ All passwords reset")

if __name__ == "__main__":
    asyncio.run(reset_passwords())
