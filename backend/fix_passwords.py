#!/usr/bin/env python3
import asyncio
from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models import User
from app.core.security import get_password_hash

async def fix_passwords():
    fixes = [
        ('admin@hr.com', 'admin123'),
        ('hr@hr.com', 'hr123'),
        ('candidate@test.com', 'candidate123')
    ]
    async with AsyncSessionLocal() as db:
        for email, password in fixes:
            result = await db.execute(select(User).where(User.email == email))
            user = result.scalar_one_or_none()
            if user:
                user.hashed_password = await get_password_hash(password)
                print(f'Updated password for: {email}')
        await db.commit()
        print('All passwords updated successfully!')

if __name__ == "__main__":
    asyncio.run(fix_passwords())
