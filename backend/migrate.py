import asyncio
from app.database import async_engine
from app.models import Base

async def migrate():
    async with async_engine.begin() as conn:
        print("Dropping tables...")
        await conn.run_sync(Base.metadata.drop_all)
        print("Creating tables...")
        await conn.run_sync(Base.metadata.create_all)
    print("Database recreated!")

if __name__ == "__main__":
    asyncio.run(migrate())
