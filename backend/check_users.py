#!/usr/bin/env python3
"""Check all users"""
import asyncio
import sys
sys.path.insert(0, '.')

from app.database import AsyncSessionLocal, async_engine as engine
from app.models import User, Base
from sqlalchemy import select, text

async def check():
    async with AsyncSessionLocal() as session:
        # Check all users
        result = await session.execute(select(User.email, User.role, User.is_active).order_by(User.email))
        users = result.all()
        
        print("USERS IN DATABASE:")
        for email, role, is_active in users:
            print(f"  - {email} ({role}): active={is_active}")
        
        print(f"\nTotal: {len(users)} users")

asyncio.run(check())
