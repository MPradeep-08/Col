import asyncio
from sqlalchemy import text
from app.database import async_engine

async def audit():
    async with async_engine.connect() as conn:
        result = await conn.execute(text("""
            SELECT table_name, column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'public'
            ORDER BY table_name, ordinal_position
        """))
        rows = result.fetchall()
        for row in rows:
            print(f"{row[0]}.{row[1]} ({row[2]}) nullable={row[3]}")

asyncio.run(audit())
