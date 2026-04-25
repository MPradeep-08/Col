#!/usr/bin/env python3
import asyncio
import sys
import os

# Add the current directory to sys.path to allow importing from app
sys.path.insert(0, os.path.abspath('.'))

from app.database import AsyncSessionLocal
from app.models import User
from app.core.security import get_password_hash
from sqlalchemy import select

async def reset_passwords():
    print("Resetting passwords for all users...")
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User))
        users = result.scalars().all()
        
        if not users:
            print("No users found in database.")
            return

        for user in users:
            new_password = "Admin@123" if user.role == "admin" else "Test@123"
            user.hashed_password = await get_password_hash(new_password)
            print(f"Password reset for {user.email} ({user.role}) to '{new_password}'")
            
        await db.commit()
        print("\nAll passwords have been reset successfully.")

if __name__ == "__main__":
    asyncio.run(reset_passwords())
