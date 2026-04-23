#!/usr/bin/env python3
"""Create test users for HR system"""

import sys
import asyncio
sys.path.insert(0, '.')

from app.database import AsyncSessionLocal
from app.models import User
from sqlalchemy import select

async def hash_password(p):
    from app.core.security import get_password_hash
    return await get_password_hash(p)

users_to_create = [
    {"full_name": "System Admin",    "email": "admin@hr.com",     "role": "admin",     "password": "Admin@123", "is_active": True},
    {"full_name": "HR Manager",      "email": "hr@hr.com",        "role": "hr",        "password": "Test@123",  "is_active": True},
    {"full_name": "Test Candidate",  "email": "candidate@hr.com", "role": "candidate", "password": "Test@123",  "is_active": True},
    {"full_name": "Test Employee",   "email": "employee@hr.com",  "role": "employee",  "password": "Test@123",  "is_active": True},
]

async def create_users():
    async with AsyncSessionLocal() as db:
        for u in users_to_create:
            result = await db.execute(select(User).where(User.email == u["email"]))
            existing = result.scalar_one_or_none()
            if existing:
                existing.is_active = True
                existing.hashed_password = await hash_password(u["password"])  # Update password
                print(f"UPDATED: {u['email']} / {u['password']}")
            else:
                user = User(
                    full_name=u["full_name"],
                    email=u["email"],
                    hashed_password=await hash_password(u["password"]),
                    role=u["role"],
                    is_active=u["is_active"]
                )
                db.add(user)
                print(f"CREATED: {u['email']} / {u['password']}")
        await db.commit()
    print("\n✅ All users ready!")
    print("\nLogin credentials:")
    print("  Admin:     admin@hr.com     / Admin@123")
    print("  HR:        hr@hr.com        / Test@123")
    print("  Candidate: candidate@hr.com / Test@123")
    print("  Employee:  employee@hr.com  / Test@123")

if __name__ == "__main__":
    asyncio.run(create_users())
