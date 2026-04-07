import asyncio
from app.database import AsyncSessionLocal
from sqlalchemy import text

async def check():
    async with AsyncSessionLocal() as db:
        res = await db.execute(text('SELECT id, full_name, resume_path, resume_text FROM candidates WHERE id=1'))
        row = res.first()
        if row:
            print(f"ID: {row.id}")
            print(f"Name: {row.full_name}")
            print(f"Resume Path: {row.resume_path}")
            print(f"Resume Text Length: {len(row.resume_text) if row.resume_text else 0}")
            if row.resume_text:
                print(f"Resume Text Excerpt: {row.resume_text[:100]}...")
        else:
            print("No candidate found with ID 1")

if __name__ == "__main__":
    asyncio.run(check())
