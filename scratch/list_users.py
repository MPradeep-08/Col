import asyncio
from sqlalchemy import select, func
from app.database import AsyncSessionLocal
from app.models import User

async def list_all_users():
    async with AsyncSessionLocal() as db:
        # Count total
        count_stmt = select(func.count(User.id))
        total = (await db.execute(count_stmt)).scalar() or 0
        
        # List users and roles
        stmt = select(User.full_name, User.email, User.role)
        result = await db.execute(stmt)
        users = result.all()
        
        print(f"TOTAL_USERS: {total}")
        for u in users:
            print(f"USER_INFO: Name={u[0]}, Email={u[1]}, Role={u[2]}")

if __name__ == "__main__":
    asyncio.run(list_all_users())
