import sqlite3
import os

db_path = "backend/hr_system.db"
if not os.path.exists(db_path):
    # Try alternate path if running from backend
    db_path = "hr_system.db"

if not os.path.exists(db_path):
    print(f"DB not found at {db_path}")
else:
    print(f"Reading DB at: {os.path.abspath(db_path)}")
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
    tables = cursor.fetchall()
    print("TABLES:", [t[0] for t in tables])
    
    for table_tuple in tables:
        table_name = table_tuple[0]
        print(f"\n--- {table_name} ---")
        cursor.execute(f"PRAGMA table_info({table_name})")
        columns = cursor.fetchall()
        for col in columns:
            print(f"  {col[1]} ({col[2]})")
            
        cursor.execute(f"SELECT sql FROM sqlite_master WHERE name='{table_name}'")
        sql = cursor.fetchone()[0]
        print(f"CREATE SQL:\n{sql}")
    
    conn.close()
