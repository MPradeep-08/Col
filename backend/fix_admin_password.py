#!/usr/bin/env python3
"""Fix admin password"""
import asyncio
import sys
sys.path.insert(0, '.')

from app.database import AsyncSessionLocal
from app.models import User
from passlib.context import CryptContext
from sqlalchemy import select

pwd_context = CryptContext(schemes=['bcrypt'], deprecated='auto')

async def fix_admin():
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).where(User.email == 'admin@hr.com'))
        user = result.scalar_one_or_none()
        
        if user:
            print(f'Found: {user.email} (role={user.role}, active={user.is_active})')
            user.hashed_password = pwd_context.hash('admin123')
            await session.commit()
            print('✅ Password reset')
        else:
            print('User not found - creating...')
            new_user = User(
                email='admin@hr.com',
                hashed_password=pwd_context.hash('admin123'),
                full_name='Admin User',
                role='admin',
                is_active=True
            )
            session.add(new_user)
            await session.commit()
            print('✅ Created admin')

asyncio.run(fix_admin())
