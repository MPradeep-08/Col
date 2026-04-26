import asyncio
from app.database import AsyncSessionLocal
from app.models import Interview

async def check_id_19():
    async with AsyncSessionLocal() as db:
        i = await db.get(Interview, 19)
        if i:
            print(f"Interview 19: score={i.score}, type={type(i.score)}")
        else:
            print("Interview 19 not found!")

if __name__ == "__main__":
    asyncio.run(check_id_19())
