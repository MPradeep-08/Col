import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
import json

async def dump_interviews():
    engine = create_async_engine("postgresql+asyncpg://postgres:0000@localhost:5432/hrdb")
    async with engine.connect() as conn:
        res = await conn.execute(text("SELECT id, questions_json, answers_json FROM interviews ORDER BY id DESC LIMIT 1"))
        row = res.fetchone()
        if row:
            print(f"ID: {row[0]}")
            qs = json.loads(row[1])
            ans = json.loads(row[2])
            print(f"First Question: {qs[0] if qs else 'Empty'}")
            print(f"First Answer: {ans[0] if ans else 'Empty'}")
            print(f"Full Questions Type: {type(qs)}")
            print(f"Full Answers: {ans}")
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(dump_interviews())
