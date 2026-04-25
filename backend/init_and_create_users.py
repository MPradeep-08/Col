#!/usr/bin/env python3
"""Initialize database and create test users"""
import asyncio
import sys
sys.path.insert(0, '.')

from sqlalchemy import select
from app.database import async_engine, AsyncSessionLocal, init_db
from app.models import User, Base
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=['bcrypt'], deprecated='auto')

# Passlib/Bcrypt 4.0 compatibility hack
try:
    import passlib.handlers.bcrypt
    import bcrypt
    if not hasattr(bcrypt, "__about__"):
        class MockAbout:
            __version__ = getattr(bcrypt, "__version__", "4.0.0")
        bcrypt.__about__ = MockAbout()
    passlib.handlers.bcrypt._BcryptCommon._finalize_backend_mixin = classmethod(lambda cls, name, dryrun: True)
except Exception:
    pass

async def main():
    print("Initializing database...")
    
    # Create all tables
    async with async_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("Tables created")
    
    # Create test users
    test_users = [
        {"email": "admin@hr.com", "password": "admin123", "full_name": "Admin User", "role": "admin"},
        {"email": "hr@hr.com", "password": "hr123", "full_name": "HR Manager", "role": "hr"},
        {"email": "employee@hr.com", "password": "employee123", "full_name": "Employee", "role": "employee"},
        {"email": "candidate@test.com", "password": "candidate123", "full_name": "Candidate", "role": "candidate"},
    ]
    
    async with AsyncSessionLocal() as db:
        created = 0
        for user_data in test_users:
            result = await db.execute(select(User).where(User.email == user_data["email"]))
            existing = result.scalar_one_or_none()
            
            if not existing:
                user = User(
                    email=user_data["email"],
                    hashed_password=pwd_context.hash(user_data["password"]),
                    full_name=user_data["full_name"],
                    role=user_data["role"],
                    is_active=True
                )
                db.add(user)
                print(f"  Created: {user_data['email']} ({user_data['role']})")
                created += 1
            else:
                print(f"  Exists: {user_data['email']}")
        
        await db.commit()
        print(f"\n✅ Created {created} users")

if __name__ == "__main__":
    asyncio.run(main())
