import asyncio
from sqlalchemy import text
from app.database import engine


async def migrate():
    async with engine.begin() as conn:
        await conn.execute(
            text(
                "ALTER TABLE candidates "
                "ADD COLUMN IF NOT EXISTS questions_json TEXT"
            )
        )
        print("SUCCESS: Column added!")


if __name__ == "__main__":
    asyncio.run(migrate())

