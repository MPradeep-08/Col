#!/usr/bin/env python3
"""
Database Sync Script
Execute missing columns based on audit results
"""
import asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine
from app.database import DATABASE_URL

async def sync_database():
    """Execute ALTER TABLE statements to sync database"""
    engine = create_async_engine(DATABASE_URL)
    
    sync_statements = [
        "ALTER TABLE interviews ADD COLUMN IF NOT EXISTS interview_type VARCHAR NULL;",
        "ALTER TABLE interviews ADD COLUMN IF NOT EXISTS notes TEXT NULL;", 
        "ALTER TABLE interviews ADD COLUMN IF NOT EXISTS duration_minutes INTEGER NULL;",
        "ALTER TABLE interviews ADD COLUMN IF NOT EXISTS location VARCHAR NULL;"
    ]
    
    print("🔧 EXECUTING DATABASE SYNC")
    print("═" * 60)
    
    async with engine.begin() as conn:
        for statement in sync_statements:
            try:
                print(f"Executing: {statement}")
                await conn.execute(text(statement))
                print("✅ Success")
            except Exception as e:
                print(f"❌ Error: {e}")
    
    print("\n✅ Database sync completed!")
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(sync_database())
