#!/usr/bin/env python3
"""
Realistic System Verification - Tests what can be tested without running servers
"""

import sys
import os
import asyncio
import json
from datetime import datetime

# Add backend to path
sys.path.insert(0, 'c:/Users/ELCOT/Desktop/HR/backend')

print("=" * 70)
print("  HR SYSTEM VERIFICATION")
print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print("=" * 70)

results = {
    "timestamp": datetime.now().isoformat(),
    "tests": []
}

def test(name, passed, details=""):
    symbol = "✓" if passed else "✗"
    print(f"\n[{symbol}] {name}")
    if details:
        print(f"    {details}")
    results["tests"].append({"name": name, "passed": passed, "details": details})
    return passed

# Test 1: Python Environment
print("\n" + "-" * 70)
print("PHASE 1: ENVIRONMENT CHECK")
print("-" * 70)

try:
    import sys
    py_version = f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}"
    test("Python Version", sys.version_info >= (3, 8), f"Python {py_version}")
except Exception as e:
    test("Python Version", False, str(e))

# Test 2: Backend Imports
print("\n" + "-" * 70)
print("PHASE 2: BACKEND IMPORTS")
print("-" * 70)

try:
    from app.config import settings
    test("Config Module", True, "Loaded successfully")
    
    # Check key settings
    env_checks = {
        "SECRET_KEY": bool(settings.SECRET_KEY),
        "DATABASE_URL": bool(settings.DATABASE_URL),
        "GROQ_API_KEY": bool(getattr(settings, 'GROQ_API_KEY', '')),
        "SMTP_USER": bool(getattr(settings, 'SMTP_USER', '')),
        "SMTP_PASS": bool(getattr(settings, 'SMTP_PASS', ''))
    }
    
    for key, is_set in env_checks.items():
        test(f"Env: {key}", is_set, f"{'SET' if is_set else 'NOT SET'}")
    
except Exception as e:
    test("Config Module", False, str(e))

# Test 3: Database (Sync check - will work with SQLite)
print("\n" + "-" * 70)
print("PHASE 3: DATABASE")
print("-" * 70)

try:
    from sqlalchemy import create_engine, inspect
    from app.config import settings
    
    # Use sync engine for inspection
    sync_url = settings.DATABASE_URL.replace('+aiosqlite', '')
    engine = create_engine(sync_url)
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    
    test("Database Connection", True, f"Found {len(tables)} tables")
    test("Tables Exist", len(tables) > 0, f"Tables: {', '.join(tables[:10])}")
    
    # Check for key tables
    required_tables = ['users', 'jobs', 'applications', 'candidates', 'employees']
    for tbl in required_tables:
        test(f"Table: {tbl}", tbl in tables, "Found" if tbl in tables else "Missing")
    
except Exception as e:
    test("Database Connection", False, str(e))

# Test 4: Router Files
print("\n" + "-" * 70)
print("PHASE 4: ROUTER FILES")
print("-" * 70)

router_path = "c:/Users/ELCOT/Desktop/HR/backend/app/routers"
if os.path.exists(router_path):
    router_files = [f for f in os.listdir(router_path) if f.endswith('.py') and not f.startswith('__')]
    test("Router Files", len(router_files) > 0, f"Found {len(router_files)} routers: {', '.join(router_files)}")
else:
    test("Router Files", False, "Directory not found")

# Test 5: Frontend Dependencies
print("\n" + "-" * 70)
print("PHASE 5: FRONTEND")
print("-" * 70)

frontend_path = "c:/Users/ELCOT/Desktop/HR/frontend"
if os.path.exists(frontend_path):
    node_modules = os.path.exists(os.path.join(frontend_path, "node_modules"))
    test("node_modules", node_modules, "Installed" if node_modules else "Not installed - run: cd frontend && npm install")
    
    env_file = os.path.exists(os.path.join(frontend_path, ".env"))
    test("Frontend .env", env_file, "Found" if env_file else "Not found")
else:
    test("Frontend", False, "Directory not found")

# Test 6: Key Modules Load
print("\n" + "-" * 70)
print("PHASE 6: MODULE LOADING")
print("-" * 70)

modules_to_test = [
    "app.models",
    "app.schemas", 
    "app.utils",
    "app.services.ai_service",
    "app.services.email_service"
]

for mod in modules_to_test:
    try:
        __import__(mod)
        test(f"Import: {mod}", True, "OK")
    except Exception as e:
        test(f"Import: {mod}", False, str(e)[:50])

# Test 7: Static Directories
print("\n" + "-" * 70)
print("PHASE 7: DIRECTORIES")
print("-" * 70)

dirs_to_check = [
    ("uploads", "c:/Users/ELCOT/Desktop/HR/backend/uploads"),
    ("logs", "c:/Users/ELCOT/Desktop/HR/backend/logs"),
]

for name, path in dirs_to_check:
    exists = os.path.exists(path)
    test(f"Dir: {name}", exists, "Exists" if exists else "Missing")

# Summary
print("\n" + "=" * 70)
print("SUMMARY")
print("=" * 70)

total = len(results["tests"])
passed = len([t for t in results["tests"] if t["passed"]])
failed = total - passed

print(f"\nTotal Tests: {total}")
print(f"Passed: {passed}")
print(f"Failed: {failed}")
print(f"Success Rate: {(passed/total*100):.1f}%" if total > 0 else "N/A")

# Save report
report_file = "c:/Users/ELCOT/Desktop/HR/verification_report.json"
with open(report_file, 'w') as f:
    json.dump(results, f, indent=2)
print(f"\nReport saved to: {report_file}")

# Final status
if failed == 0:
    print("\n" + "=" * 70)
    print("STATUS: ALL CHECKS PASSED")
    print("=" * 70)
    print("\nTo start the system:")
    print("  1. Backend: cd backend && .venv\\Scripts\\uvicorn app.main:app --reload --port 8000")
    print("  2. Frontend: cd frontend && npm run dev")
    print("  3. Open: http://localhost:5173")
else:
    print("\n" + "=" * 70)
    print("STATUS: ISSUES FOUND - SEE DETAILS ABOVE")
    print("=" * 70)
    sys.exit(1)
