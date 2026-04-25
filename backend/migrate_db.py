import sqlite3

def add_missing_columns():
    conn = sqlite3.connect('hr_system.db')
    c = conn.cursor()
    
    missing_columns = {
        'evaluation_report': 'TEXT',
        'confidence_level': 'VARCHAR',
        'missing_skills': 'TEXT',
        'difficulty_level': 'VARCHAR'
    }
    
    for col, dtype in missing_columns.items():
        try:
            c.execute(f"ALTER TABLE interviews ADD COLUMN {col} {dtype};")
            print(f"Added column {col}")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e).lower():
                print(f"Column {col} already exists")
            else:
                print(f"Error adding {col}: {e}")
                
    conn.commit()
    conn.close()
    print("Database migration complete.")

if __name__ == '__main__':
    add_missing_columns()
