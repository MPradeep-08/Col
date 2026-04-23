"""
TASK 2 - SPECIAL CHARACTER TESTS
Run with: python tests/special_chars_test.py
"""
import asyncio
import aiohttp
import json
from datetime import datetime
from tabulate import tabulate

BASE_URL = "http://localhost:8000/api"

# Test values for text fields
TEST_VALUES = [
    ("José Martínez", "Accented characters"),
    ("O'Brien", "Apostrophe"),
    ("Müller", "Umlaut"),
    ("<script>alert(1)</script>", "XSS attempt"),
    ("'; DROP TABLE users; --", "SQL injection"),
    ("A" * 500, "500 characters"),
    ("null", "Literal word null"),
    ("undefined", "Literal word undefined"),
    ("99999999999999", "Large number as text"),
]

ENDPOINTS = [
    ("POST", "/auth/register", {
        "full_name": "TEST_VALUE",
        "email": f"test_{int(datetime.now().timestamp())}@test.com",
        "password": "test12345",
        "role": "candidate"
    }, "full_name"),
    ("POST", "/admin/jobs", {
        "title": "TEST_VALUE",
        "description": "This is a comprehensive job description for testing special characters and input validation across various edge cases.",
        "requirements": "Bachelor degree in relevant field, 3+ years professional experience, strong technical and communication skills.",
        "department": "Engineering",
        "location": "Remote",
        "salary_range": "$50000-$80000"
    }, "title"),
]

results_table = []

async def login_admin(session):
    """Login as admin - session maintains cookies"""
    async with session.post(
        f"{BASE_URL}/auth/login",
        params={"remember_me": "false"},
        json={"email": "admin@hr.com", "password": "admin123"}
    ) as resp:
        if resp.status == 200:
            print("  Admin login successful")
            return True
        print(f"  Login failed: {resp.status}")
        return False

async def test_endpoint_value(session, method, endpoint, payload_template, field, test_value, test_desc):
    """Test a single endpoint with a single value"""
    payload = {**payload_template}
    payload[field] = test_value
    
    try:
        if method == "POST":
            async with session.post(f"{BASE_URL}{endpoint}", json=payload) as resp:
                status = resp.status
                text = await resp.text()
        elif method == "PUT":
            async with session.put(f"{BASE_URL}{endpoint}", json=payload) as resp:
                status = resp.status
                text = await resp.text()
        else:
            return None
        
        # Check for XSS vulnerability
        xss_vulnerable = False
        if "<script>" in test_value and status in [200, 201]:
            # Check if the value was stored and returned unescaped
            if "<script>" in text:
                xss_vulnerable = True
        
        # Determine pass/fail
        if status == 500:
            result = "FAIL (500 error)"
        elif xss_vulnerable:
            result = "FAIL (XSS vulnerable)"
        elif status in [200, 201]:
            result = "PASS (stored)"
        elif status == 400:
            result = "PASS (rejected gracefully)"
        elif status == 422:
            result = "PASS (validation error)"
        else:
            result = f"? ({status})"
        
        return {
            "endpoint": f"{method} {endpoint}",
            "value": test_value[:30] + "..." if len(test_value) > 30 else test_value,
            "test_type": test_desc,
            "status": status,
            "result": result
        }
    except Exception as e:
        return {
            "endpoint": f"{method} {endpoint}",
            "value": test_value[:30] + "..." if len(test_value) > 30 else test_value,
            "test_type": test_desc,
            "status": "ERR",
            "result": f"ERROR: {str(e)[:50]}"
        }

async def run_tests():
    print("\n" + "="*80)
    print("SPECIAL CHARACTER TEST SUITE")
    print("="*80)
    print(f"Testing against: {BASE_URL}")
    print("Make sure the backend is running!")
    
    all_results = []
    
    async with aiohttp.ClientSession() as session:
        # Login as admin for protected endpoints
        admin_logged_in = await login_admin(session)
        if not admin_logged_in:
            print("WARNING: Could not login as admin - protected endpoint tests may fail")
        
        for method, endpoint, payload_template, field in ENDPOINTS:
            print(f"\nTesting {method} {endpoint}...")
            
            # Use separate sessions for public vs protected endpoints
            if endpoint == "/auth/register":
                # Public endpoint - use fresh session
                async with aiohttp.ClientSession() as public_session:
                    for test_value, test_desc in TEST_VALUES:
                        if field == "email":
                            actual_value = f"test_{int(datetime.now().timestamp())}_{test_value[:10]}@test.com"
                        elif field == "title":
                            actual_value = f"{test_value} - {int(datetime.now().timestamp())}"
                        else:
                            actual_value = test_value
                        
                        result = await test_endpoint_value(
                            public_session, method, endpoint, payload_template, field, 
                            actual_value, test_desc
                        )
                        if result:
                            all_results.append(result)
                            print(f"  {test_desc}: {result['result']}")
            else:
                # Protected endpoint - use admin session
                for test_value, test_desc in TEST_VALUES:
                    if field == "email":
                        actual_value = f"test_{int(datetime.now().timestamp())}_{test_value[:10]}@test.com"
                    elif field == "title":
                        actual_value = f"{test_value} - {int(datetime.now().timestamp())}"
                    else:
                        actual_value = test_value
                    
                    result = await test_endpoint_value(
                        session, method, endpoint, payload_template, field, 
                        actual_value, test_desc
                    )
                    if result:
                        all_results.append(result)
                        print(f"  {test_desc}: {result['result']}")
    
    # Print summary table
    print("\n" + "="*80)
    print("TEST RESULTS TABLE")
    print("="*80)
    
    headers = ["Endpoint", "Value", "Test Type", "Status", "Result"]
    table_data = [[r["endpoint"], r["value"], r["test_type"], r["status"], r["result"]] for r in all_results]
    
    print(tabulate(table_data, headers=headers, tablefmt="grid"))
    
    # Summary
    fail_count = sum(1 for r in all_results if "FAIL" in r["result"])
    pass_count = len(all_results) - fail_count
    
    print("\n" + "="*80)
    print("SUMMARY")
    print("="*80)
    print(f"Total tests: {len(all_results)}")
    print(f"Passed: {pass_count}")
    print(f"Failed: {fail_count}")
    
    if fail_count > 0:
        print("\nFailed tests:")
        for r in all_results:
            if "FAIL" in r["result"]:
                print(f"  - {r['endpoint']}: {r['test_type']} → {r['result']}")
    
    return fail_count == 0

if __name__ == "__main__":
    try:
        result = asyncio.run(run_tests())
        exit(0 if result else 1)
    except ImportError as e:
        print(f"Missing dependency: {e}")
        print("Install with: pip install aiohttp tabulate")
        exit(1)
