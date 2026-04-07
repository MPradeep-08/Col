import asyncio, os
from dotenv import load_dotenv
load_dotenv()
import sys
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))
from app.database import AsyncSessionLocal, init_db
from app.models import User
from sqlalchemy import select, text
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def create_admin():
    async with AsyncSessionLocal() as db:
        # Check if table exists, if not init_db
        try:
            await db.execute(text("SELECT full_name FROM users LIMIT 1"))
        except Exception:
            await init_db()
        
        email = os.getenv("ADMIN_EMAIL", "admin@hr.com")
    password = os.getenv("ADMIN_PASSWORD", "Admin123!")
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User).where(User.email == email))
        if result.scalar_one_or_none():
            print(f"Admin already exists: {email}")
            return
        admin = User(
            full_name="Admin",
            email=email,
            hashed_password=pwd_context.hash(password),
            role="admin",
            is_active=True
        )
        db.add(admin)
        await db.commit()
        print(f"Admin created: {email} / {password}")

if __name__ == "__main__":
    asyncio.run(create_admin())
