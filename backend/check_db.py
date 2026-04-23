import sqlite3

conn = sqlite3.connect('test.db')
cur = conn.cursor()

# List all tables
cur.execute("SELECT name FROM sqlite_master WHERE type='table'")
tables = cur.fetchall()
print("Tables:", tables)

# If user table exists, show users
for (t,) in tables:
    if 'user' in t.lower():
        print(f"\n--- {t} ---")
        cur.execute(f"SELECT id, email, role, is_active FROM {t} LIMIT 20")
        for row in cur.fetchall():
            print(row)

conn.close()
