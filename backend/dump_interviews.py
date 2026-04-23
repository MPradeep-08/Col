import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

async def dump_interviews():
    engine = create_async_engine("postgresql+asyncpg://postgres:0000@localhost:5432/hrdb")
    async with engine.connect() as conn:
        res = await conn.execute(text("SELECT id, candidate_id, questions_json FROM interviews ORDER BY id DESC LIMIT 5"))
        rows = res.fetchall()
        print(f"Interviews: {rows}")
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(dump_interviews())
