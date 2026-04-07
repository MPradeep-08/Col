#!/usr/bin/env python3
"""
Database Schema Audit Script
Compares SQLAlchemy models with actual PostgreSQL database schema
"""
import asyncio
import sys
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from app.database import DATABASE_URL
from app.models import Base, User, Candidate, Job, Application, Interview, Employee, Notification, AuditLog, PasswordResetToken

async def get_db_schema():
    """Get actual database schema from PostgreSQL"""
    engine = create_async_engine(DATABASE_URL)
    async with engine.begin() as conn:
        result = await conn.execute(text("""
            SELECT table_name, column_name, data_type, is_nullable
            FROM information_schema.columns 
            WHERE table_schema = 'public'
            ORDER BY table_name, ordinal_position
        """))
        rows = result.fetchall()
    
    db_schema = {}
    for table_name, column_name, data_type, is_nullable in rows:
        if table_name not in db_schema:
            db_schema[table_name] = []
        db_schema[table_name].append({
            'column': column_name,
            'type': data_type,
            'nullable': is_nullable == 'YES'
        })
    
    await engine.dispose()
    return db_schema

def get_model_schema():
    """Get schema from SQLAlchemy models"""
    model_schema = {}
    
    models = [
        ('users', User),
        ('candidates', Candidate), 
        ('jobs', Job),
        ('applications', Application),
        ('interviews', Interview),
        ('employees', Employee),
        ('notifications', Notification),
        ('audit_logs', AuditLog),
        ('password_reset_tokens', PasswordResetToken)
    ]
    
    for table_name, model in models:
        columns = []
        for column in model.__table__.columns:
            columns.append({
                'column': column.name,
                'type': str(column.type),
                'nullable': column.nullable
            })
        model_schema[table_name] = columns
    
    return model_schema

async def main():
    print("═" * 60)
    print("DATABASE SCHEMA AUDIT")
    print("═" * 60)
    
    # Get schemas
    print("\n📊 Getting database schema...")
    db_schema = await get_db_schema()
    
    print("📋 Getting model schema...")
    model_schema = get_model_schema()
    
    # Compare schemas
    print("\n🔍 COMPARING SCHEMAS")
    print("═" * 60)
    
    all_tables = set(db_schema.keys()) | set(model_schema.keys())
    
    for table in sorted(all_tables):
        print(f"\n📁 Table: {table}")
        print("-" * 40)
        
        db_columns = {col['column']: col for col in db_schema.get(table, [])}
        model_columns = {col['column']: col for col in model_schema.get(table, [])}
        
        all_columns = set(db_columns.keys()) | set(model_columns.keys())
        
        for col in sorted(all_columns):
            db_col = db_columns.get(col)
            model_col = model_columns.get(col)
            
            if db_col and model_col:
                # Both exist - check compatibility
                status = "✅"
                if db_col['nullable'] != model_col['nullable']:
                    status = "⚠️"
                print(f"  {status} {col}: DB({db_col['type']}) vs Model({model_col['type']})")
            elif model_col and not db_col:
                print(f"  ❌ MISSING in DB: {col} ({model_col['type']})")
            elif db_col and not model_col:
                print(f"  ⚠️ EXTRA in DB: {col} ({db_col['type']})")
    
    # Generate sync SQL
    print("\n🔧 SYNC SQL GENERATION")
    print("═" * 60)
    
    for table in sorted(model_schema.keys()):
        db_columns = {col['column']: col for col in db_schema.get(table, [])}
        model_columns = {col['column']: col for col in model_schema.get(table, [])}
        
        missing_columns = set(model_columns.keys()) - set(db_columns.keys())
        
        if missing_columns:
            print(f"\n-- Table: {table}")
            for col in missing_columns:
                model_col = model_columns[col]
                nullable = "NULL" if model_col['nullable'] else "NOT NULL"
                print(f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS {col} {model_col['type']} {nullable};")

if __name__ == "__main__":
    asyncio.run(main())
