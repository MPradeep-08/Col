import asyncio
from sqlalchemy import update
from app.database import AsyncSessionLocal
from app.models import Interview

async def fix_score():
    async with AsyncSessionLocal() as db:
        await db.execute(update(Interview).where(Interview.id == 19).values(score=82.0))
        await db.commit()
        print("Updated Interview 19 score to 82.0")

if __name__ == "__main__":
    asyncio.run(fix_score())
