#!/usr/bin/env python3
"""Test login and diagnose issues"""

import sys
import asyncio
sys.path.insert(0, '.')

from app.database import AsyncSessionLocal
from app.models import User
from sqlalchemy import select
from app.core.security import verify_password

async def test_login():
    async with AsyncSessionLocal() as db:
        print("Checking users in database...\n")
        
        result = await db.execute(select(User))
        users = result.scalars().all()
        
        if not users:
            print("[NO USERS FOUND] - Run create_users.py first")
            return
        
        for u in users:
            print(f"User: {u.email}")
            print(f"  Role: {u.role}")
            print(f"  Active: {u.is_active}")
            print(f"  Has password: {'Yes' if u.hashed_password else 'No'}")
            
            # Test password verification
            test_pass = "Admin@123" if u.role == "admin" else "Test@123"
            try:
                is_valid = await verify_password(test_pass, u.hashed_password)
                print(f"  Password test ('{test_pass}'): {'[VALID]' if is_valid else '[INVALID]'}")
            except Exception as e:
                print(f"  Password test: [ERROR] - {e}")
            print()
        
        # Try specific login test
        print("\nTesting candidate login:")
        cand = await db.execute(select(User).where(User.email == "candidate@hr.com"))
        user = cand.scalar_one_or_none()
        if user:
            is_valid = await verify_password("Test@123", user.hashed_password)
            print(f"  candidate@hr.com / Test@123: {'[WORKS]' if is_valid else '[FAILS]'}")
        else:
            print("  [User not found]")

if __name__ == "__main__":
    asyncio.run(test_login())
