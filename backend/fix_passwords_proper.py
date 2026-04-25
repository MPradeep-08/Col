#!/usr/bin/env python3
"""Fix passwords using proper async methods"""
import asyncio
import sys
sys.path.insert(0, '.')

from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models import User
from app.core.security import get_password_hash

async def fix_passwords():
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
                # Use the same async function as the backend
                user.hashed_password = await get_password_hash(password)
                print(f"✅ Fixed password for {email}")
            else:
                print(f"⚠️ User not found: {email}")
        
        await db.commit()
        print("\n✅ All passwords fixed using proper async hashing")

if __name__ == "__main__":
    asyncio.run(fix_passwords())
