import asyncio
from app.database import AsyncSessionLocal
from app.models import User
from sqlalchemy import update

async def activate_all():
    async with AsyncSessionLocal() as db:
        await db.execute(update(User).values(is_active=True))
        await db.commit()
        print("All users have been activated successfully.")

if __name__ == "__main__":
    asyncio.run(activate_all())
