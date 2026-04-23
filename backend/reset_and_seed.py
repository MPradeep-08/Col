"""
reset_and_seed.py — Full DB Reset & User Seeder
================================================
Run this from the backend/ directory:
  .venv\Scripts\python.exe reset_and_seed.py

Standardized Credentials for this project.
"""

import asyncio
import sys
import os

# Add current directory to path so we can import app
sys.path.append(os.getcwd())

from sqlalchemy import text
from app.core.security import get_password_hash
from app.database import async_engine, init_db

USERS = [
    {"email": "admin@hr.com",     "password": "Admin123!", "role": "admin",     "name": "System Admin",   "active": True},
    {"email": "hr@hr.com",        "password": "Test@123",  "role": "hr",        "name": "HR Manager",     "active": True},
    {"email": "candidate@hr.com", "password": "Test@123",  "role": "candidate", "name": "Test Candidate", "active": True},
    {"email": "employee@hr.com",  "password": "Test@123",  "role": "employee",  "name": "Test Employee",  "active": True},
]

async def reset():
    print("=" * 55)
    print("  HR System - DB Reset & Seed")
    print("=" * 55)

    # Step 1: Create all tables (idempotent)
    print("\n[1/3] Initializing tables...")
    await init_db()
    print("      [OK] Tables ready")

    async with async_engine.begin() as conn:
        # Step 2: Clear users (cascade order)
        print("\n[2/3] Clearing existing user data...")
        tables_to_clear = [
            "audit_logs", 
            "notifications", 
            "leave_requests",
            "interviews", 
            "applications", 
            "employees", 
            "candidates", 
            "jobs", 
            "users"
        ]
        for tbl in tables_to_clear:
            try:
                await conn.execute(text(f"DELETE FROM {tbl}"))
                print(f"      [OK] Cleared: {tbl}")
            except Exception as e:
                if "does not exist" in str(e).lower() or "no such table" in str(e).lower():
                     print(f"      [SKIP] Table {tbl} does not exist.")
                else:
                    print(f"      [ERR] Could not clear {tbl}: {e}")

        # Step 3: Seed users
        print("\n[3/3] Seeding users...")
        for u in USERS:
            hashed = await get_password_hash(u["password"])
            await conn.execute(
                text("""
                    INSERT INTO users (email, hashed_password, role, is_active, full_name)
                    VALUES (:email, :pw, :role, :active, :name)
                """),
                {"email": u["email"], "pw": hashed, "role": u["role"],
                 "active": u["active"], "name": u["name"]}
            )
            print(f"      [OK] {u['role']:10s}  {u['email']:20s}  pw: {u['password']}")

        # Verify
        result = await conn.execute(text("SELECT id, email, role, is_active FROM users ORDER BY id"))
        rows = result.fetchall()

    print(f"\n" + "-"*55)
    print(f"  [DONE] {len(rows)} users seeded successfully")
    print("-"*55)
    print("\n  LOGIN CREDENTIALS")
    print(f"  {'Role':<12} {'Email':<22} {'Password'}")
    print(f"  {'----':<12} {'-----':<22} {'--------'}")
    for u in USERS:
        print(f"  {u['role']:<12} {u['email']:<22} {u['password']}")
    print()

if __name__ == "__main__":
    asyncio.run(reset())
