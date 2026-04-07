import asyncio, os, sys
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))
from dotenv import load_dotenv
load_dotenv()
from app.database import AsyncSessionLocal
from app.models import User
from sqlalchemy import delete

async def reset(email):
    async with AsyncSessionLocal() as db:
        await db.execute(delete(User).where(User.email == email))
        await db.commit()
        print(f"Deleted user: {email}")

if __name__ == "__main__":
    asyncio.run(reset("bluebeast617@gmail.com"))
