import asyncio 
from sqlalchemy import text 
from app.database import async_engine 
from passlib.context import CryptContext 

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto") 

async def fix_admin(): 
    async with async_engine.begin() as conn: 
        # Delete ALL existing users and related data
        await conn.execute(text("DELETE FROM notifications")) 
        await conn.execute(text("DELETE FROM interviews")) 
        await conn.execute(text("DELETE FROM applications")) 
        await conn.execute(text("DELETE FROM candidates")) 
        await conn.execute(text("DELETE FROM employees")) 
        await conn.execute(text("DELETE FROM jobs")) 
        await conn.execute(text("DELETE FROM users")) 
        print("Deleted all existing users and related data") 
        
        # Create ONLY the admin user 
        hashed = pwd_context.hash("admin123!") 
        await conn.execute(text(""" 
            INSERT INTO users (email, hashed_password, role, is_active, full_name) 
            VALUES (:email, :password, :role, :active, :name) 
        """), { 
            "email": "admin@hr.com", 
            "password": hashed, 
            "role": "admin", 
            "active": True, 
            "name": "Admin" 
        }) 
        print("Created admin user: admin@hr.com / admin123!") 
        
        # Verify 
        result = await conn.execute(text("SELECT id, email, role FROM users")) 
        users = result.fetchall() 
        print(f"Total users in DB: {len(users)}") 
        for u in users: 
            print(f"  - ID:{u[0]} Email:{u[1]} Role:{u[2]}") 

if __name__ == "__main__":
    asyncio.run(fix_admin()) 
