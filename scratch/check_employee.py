import asyncio
from app.database import AsyncSessionLocal
from app.models import User, Employee

async def check_employee():
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(User).where(User.email == "employee@hr.com"))
        user = res.scalar_one_or_none()
        if user:
            print(f"User: {user.full_name}, Role: {user.role}")
            emp_res = await db.execute(select(Employee).where(Employee.user_id == user.id))
            emp = emp_res.scalar_one_or_none()
            if emp:
                print(f"Employee Profile found: ID {emp.id}, Dept {emp.department}, Pos {emp.position}")
            else:
                print("No Employee profile found for this user. Need to onboard.")
        else:
            print("User employee@hr.com not found.")

if __name__ == "__main__":
    from sqlalchemy import select
    asyncio.run(check_employee())
