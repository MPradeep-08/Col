#!/usr/bin/env python3
"""Fix admin password"""
import asyncio
from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models import User
from app.core.security import get_password_hash, verify_password

async def fix_password():
    async with AsyncSessionLocal() as db:
        # Get admin user
        result = await db.execute(select(User).where(User.email == "admin@hr.com"))
        user = result.scalar_one_or_none()
        
        if user:
            print(f"Found user: {user.email}")
            print(f"Current hash: {user.hashed_password[:50]}...")
            
            # Test current password
            test = verify_password("Admin123!", user.hashed_password)
            print(f"Password 'Admin123!' valid: {test}")
            
            # Reset password
            new_hash = get_password_hash("admin123")
            user.hashed_password = new_hash
            await db.commit()
            print(f"Password reset to: admin123")
            
            # Verify new password
            result2 = await db.execute(select(User).where(User.email == "admin@hr.com"))
            user2 = result2.scalar_one_or_none()
            test2 = verify_password("admin123", user2.hashed_password)
            print(f"New password valid: {test2}")
        else:
            print("User not found!")

if __name__ == "__main__":
    asyncio.run(fix_password())
