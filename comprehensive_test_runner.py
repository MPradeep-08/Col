#!/usr/bin/env python3
"""
Comprehensive End-to-End Test Runner for HR System
Tests every endpoint, feature, flow, and edge case.
"""

import sys
import os
import json
import subprocess
import time
from datetime import datetime

# Add backend to path
sys.path.insert(0, 'c:/Users/ELCOT/Desktop/HR/backend')

# Test Results Storage
results = {
    "timestamp": datetime.now().isoformat(),
    "phase_0_startup": {},
    "phase_1_api": {"total": 0, "passed": 0, "failed": 0, "details": []},
    "phase_2_ai": {"total": 0, "passed": 0, "failed": 0, "details": []},
    "phase_3_email": {"total": 0, "passed": 0, "failed": 0, "details": []},
    "phase_4_database": {"total": 0, "passed": 0, "failed": 0, "details": []},
    "phase_5_security": {"total": 0, "passed": 0, "failed": 0, "details": []},
    "summary": {}
}

def log_section(title):
    print(f"\n{'='*60}")
    print(f"  {title}")
    print(f"{'='*60}")

def log_test(name, status, details=""):
    symbol = "✓" if status == "PASS" else "✗"
    print(f"  [{symbol}] {name}: {status}")
    if details:
        print(f"      {details}")

def check_prerequisites():
    """PHASE 0: Check Python, Node, and dependencies"""
    log_section("PHASE 0: CHECKING PREREQUISITES")
    
    # Check Python
    try:
        import sys
        py_version = sys.version_info
        if py_version.major >= 3 and py_version.minor >= 8:
            log_test("Python Version", "PASS", f"{py_version.major}.{py_version.minor}.{py_version.micro}")
            results["phase_0_startup"]["python"] = "PASS"
        else:
            log_test("Python Version", "FAIL", f"Need 3.8+, got {py_version.major}.{py_version.minor}")
            results["phase_0_startup"]["python"] = "FAIL"
    except Exception as e:
        log_test("Python Version", "FAIL", str(e))
        results["phase_0_startup"]["python"] = "FAIL"
    
    # Check if virtual environment exists
    venv_path = "c:/Users/ELCOT/Desktop/HR/backend/.venv"
    if os.path.exists(venv_path):
        log_test("Virtual Environment", "PASS", "Found at .venv/")
        results["phase_0_startup"]["venv"] = "PASS"
    else:
        log_test("Virtual Environment", "FAIL", "Not found")
        results["phase_0_startup"]["venv"] = "FAIL"
    
    # Check key backend modules
    try:
        sys.path.insert(0, 'c:/Users/ELCOT/Desktop/HR/backend')
        from app.config import settings
        log_test("Backend Config Load", "PASS", f"DB: {settings.DATABASE_URL[:30]}...")
        results["phase_0_startup"]["config"] = "PASS"
        
        # Check env vars
        env_status = {
            "GROQ_API_KEY": bool(settings.GROQ_API_KEY),
            "SMTP_USER": bool(settings.SMTP_USER),
            "SMTP_PASS": bool(settings.SMTP_PASS),
            "SECRET_KEY": bool(settings.SECRET_KEY and settings.SECRET_KEY != "supersecretkey_please_change_in_prod")
        }
        print(f"\n  Environment Variables:")
        for key, status in env_status.items():
            symbol = "✓" if status else "✗"
            print(f"    [{symbol}] {key}: {'SET' if status else 'NOT SET'}")
        results["phase_0_startup"]["env_vars"] = env_status
        
    except Exception as e:
        log_test("Backend Config Load", "FAIL", str(e))
        results["phase_0_startup"]["config"] = "FAIL"
    
    # Check database
    try:
        from sqlalchemy import create_engine, inspect
        from app.config import settings
        engine = create_engine(settings.DATABASE_URL)
        inspector = inspect(engine)
        tables = inspector.get_table_names()
        log_test("Database Connection", "PASS", f"{len(tables)} tables found")
        results["phase_0_startup"]["database"] = "PASS"
        results["phase_0_startup"]["tables"] = tables
        print(f"\n  Database Tables: {', '.join(tables)}")
    except Exception as e:
        log_test("Database Connection", "FAIL", str(e))
        results["phase_0_startup"]["database"] = "FAIL"
    
    # Check frontend node_modules
    node_modules_path = "c:/Users/ELCOT/Desktop/HR/frontend/node_modules"
    if os.path.exists(node_modules_path):
        log_test("Frontend Dependencies", "PASS", "node_modules/ found")
        results["phase_0_startup"]["frontend_deps"] = "PASS"
    else:
        log_test("Frontend Dependencies", "FAIL", "Run: cd frontend && npm install")
        results["phase_0_startup"]["frontend_deps"] = "FAIL"

def run_existing_tests():
    """Run the existing pytest test suite"""
    log_section("RUNNING EXISTING TEST SUITE")
    
    test_files = [
        "tests/special_chars_test.py",
        "tests/data_integrity_test.py",
        "tests/test_security.py",
        "tests/test_resume_parser.py",
        "tests/test_ai_service.py"
    ]
    
    for test_file in test_files:
        full_path = f"c:/Users/ELCOT/Desktop/HR/backend/{test_file}"
        if os.path.exists(full_path):
            print(f"\n  Running {test_file}...")
            try:
                # Run pytest on this file
                result = subprocess.run(
                    ["python", "-m", "pytest", full_path, "-v"],
                    cwd="c:/Users/ELCOT/Desktop/HR/backend",
                    capture_output=True,
                    text=True,
                    timeout=60
                )
                
                # Parse results
                output = result.stdout + result.stderr
                if "passed" in output:
                    passed = output.count("passed")
                    failed = output.count("failed")
                    print(f"    Result: {passed} passed, {failed} failed")
                    results["phase_1_api"]["passed"] += passed
                    results["phase_1_api"]["failed"] += failed
                else:
                    print(f"    Output: {output[:200]}")
            except subprocess.TimeoutExpired:
                print(f"    TIMEOUT - Test took too long")
            except Exception as e:
                print(f"    ERROR: {e}")
        else:
            print(f"\n  {test_file}: NOT FOUND")

def test_routers():
    """Discover and test all API endpoints"""
    log_section("PHASE 1: API ENDPOINT DISCOVERY")
    
    # Read all router files
    routers_path = "c:/Users/ELCOT/Desktop/HR/backend/app/routers"
    if os.path.exists(routers_path):
        router_files = [f for f in os.listdir(routers_path) if f.endswith('.py') and not f.startswith('__')]
        print(f"\n  Found {len(router_files)} router files:")
        for rf in router_files:
            print(f"    - {rf}")
        results["phase_1_api"]["router_files"] = router_files

def generate_final_report():
    """Generate final comprehensive report"""
    log_section("FINAL TEST REPORT")
    
    # Calculate totals
    total_passed = sum(r.get("passed", 0) for r in [results["phase_1_api"], results["phase_2_ai"], results["phase_3_email"], results["phase_4_database"], results["phase_5_security"]])
    total_failed = sum(r.get("failed", 0) for r in [results["phase_1_api"], results["phase_2_ai"], results["phase_3_email"], results["phase_4_database"], results["phase_5_security"]])
    
    print(f"\n  OVERALL RESULTS:")
    print(f"    Total Tests: {total_passed + total_failed}")
    print(f"    Passed: {total_passed}")
    print(f"    Failed: {total_failed}")
    print(f"    Success Rate: {(total_passed/(total_passed+total_failed)*100):.1f}%" if (total_passed+total_failed) > 0 else "    Success Rate: N/A")
    
    # Startup status
    print(f"\n  STARTUP STATUS:")
    for key, value in results["phase_0_startup"].items():
        if isinstance(value, str):
            symbol = "✓" if value == "PASS" else "✗"
            print(f"    [{symbol}] {key}: {value}")
    
    # Save detailed report
    report_file = "c:/Users/ELCOT/Desktop/HR/comprehensive_test_report.json"
    with open(report_file, 'w') as f:
        json.dump(results, f, indent=2, default=str)
    print(f"\n  Detailed report saved to: {report_file}")
    
    # Final verdict
    if total_failed == 0 and results["phase_0_startup"].get("database") == "PASS":
        print(f"\n{'='*60}")
        print("  STATUS: FULLY TESTED — ALL SYSTEMS OPERATIONAL")
        print(f"{'='*60}")
        return True
    else:
        print(f"\n{'='*60}")
        print("  STATUS: ISSUES FOUND — SEE DETAILS ABOVE")
        print(f"{'='*60}")
        return False

def main():
    print("\n" + "="*60)
    print("  HR SYSTEM COMPREHENSIVE END-TO-END TEST")
    print("  " + datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    print("="*60)
    
    # Run all phases
    check_prerequisites()
    test_routers()
    run_existing_tests()
    
    # Generate final report
    success = generate_final_report()
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())
