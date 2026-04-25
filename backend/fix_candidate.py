import asyncio
from app.database import AsyncSessionLocal
from app.routers.auth import get_password_hash, User
from sqlalchemy import update

async def fix():
    async with AsyncSessionLocal() as session:
        # Update User password
        hashed = get_password_hash("Password123!")
        q = update(User).where(User.email == "candidate@test.com").values(hashed_password=hashed)
        await session.execute(q)
        await session.commit()
        print("Password reset for candidate@test.com to 'Password123!'")

if __name__ == "__main__":
    asyncio.run(fix())
