import asyncio
import asyncpg
from dotenv import load_dotenv
import os

load_dotenv()

async def create_db():
    # Connect to the default 'postgres' database to create the new one
    conn = await asyncpg.connect(user='postgres', password='0000', host='localhost', database='postgres')
    try:
        # Check if 'hrdb' exists
        exists = await conn.fetchval("SELECT 1 FROM pg_database WHERE datname = 'hrdb'")
        if not exists:
            # We can't use parameters in CREATE DATABASE
            await conn.execute('CREATE DATABASE hrdb')
            print("Database 'hrdb' created successfully.")
        else:
            print("Database 'hrdb' already exists.")
    except Exception as e:
        print(f"Error creating database: {e}")
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(create_db())
