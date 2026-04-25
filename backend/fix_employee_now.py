#!/usr/bin/env python3
"""Fix employee password immediately"""
import asyncio
import sys
sys.path.insert(0, '.')

from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models import User
from app.core.security import get_password_hash

async def fix():
    print("Fixing employee password...")
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).where(User.email == 'employee@company.com'))
        employee = result.scalar_one_or_none()
        
        if employee:
            print(f"Found: {employee.email}")
            employee.hashed_password = await get_password_hash('employee123')
            employee.is_active = True
            await session.commit()
            print("✅ Password reset to: employee123")
        else:
            print("Creating new employee user...")
            new_emp = User(
                email='employee@company.com',
                hashed_password=await get_password_hash('employee123'),
                full_name='Test Employee',
                role='employee',
                is_active=True
            )
            session.add(new_emp)
            await session.commit()
            print("✅ Created employee@company.com / employee123")
        
        # Verify
        result = await session.execute(select(User).where(User.email == 'employee@company.com'))
        emp = result.scalar_one()
        from app.core.security import verify_password
        is_valid = await verify_password('employee123', emp.hashed_password)
        print(f"✅ Password verification: {is_valid}")

asyncio.run(fix())
print("\nDone!")
