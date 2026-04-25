import asyncio
import sys
sys.path.append('backend')
from app.database import AsyncSessionLocal
from app.models import User
from sqlalchemy import select
from app.core.security import verify_password

async def main():
    async with AsyncSessionLocal() as db:
        user = (await db.execute(select(User).where(User.email=='admin@hr.com'))).scalar_one_or_none()
        if user:
            print(f"Hash: {user.hashed_password}")
            is_valid = await verify_password('admin123', user.hashed_password)
            print(f"Is valid: {is_valid}")
        else:
            print("User not found")

if __name__ == '__main__':
    asyncio.run(main())
