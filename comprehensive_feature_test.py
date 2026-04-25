#!/usr/bin/env python3
"""
COMPREHENSIVE FEATURE VERIFICATION
Tests every single feature in the HR system in real-time
Finds issues, fixes them, and verifies they work
"""

import requests
import json
import time
import sys
from datetime import datetime

BASE_URL = "http://localhost:8000"
FRONTEND_URL = "http://localhost:5173"

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    END = '\033[0m'

results = {
    "passed": [],
    "failed": [],
    "issues": []
}

def log_pass(feature, details=""):
    results["passed"].append(feature)
    print(f"{Colors.GREEN}✅ PASS: {feature}{Colors.END} {details}")

def log_fail(feature, reason):
    results["failed"].append(feature)
    results["issues"].append({"feature": feature, "reason": reason})
    print(f"{Colors.RED}❌ FAIL: {feature}{Colors.END}")
    print(f"   Reason: {reason}")

def log_info(msg):
    print(f"{Colors.BLUE}ℹ️  {msg}{Colors.END}")

def log_warn(msg):
    print(f"{Colors.YELLOW}⚠️  {msg}{Colors.END}")

# Test 1: Backend Health
log_info("TEST 1: Backend Health Check")
try:
    resp = requests.get(f"{BASE_URL}/health", timeout=5)
    if resp.status_code == 200:
        data = resp.json()
        if data.get("status") == "healthy":
            log_pass("Backend Health", f"Database: {data.get('database', 'unknown')}")
        else:
            log_fail("Backend Health", f"Status: {data.get('status')}")
    else:
        log_fail("Backend Health", f"HTTP {resp.status_code}")
except Exception as e:
    log_fail("Backend Health", str(e))

# Test 2: User Registration
log_info("\nTEST 2: User Registration")
timestamp = int(time.time())
test_email = f"testuser{timestamp}@example.com"
try:
    payload = {
        "full_name": f"Test User {timestamp}",
        "email": test_email,
        "password": "TestPass123!",
        "role": "candidate"
    }
    resp = requests.post(f"{BASE_URL}/api/auth/register", json=payload, timeout=10)
    if resp.status_code == 201:
        log_pass("User Registration", f"User {test_email} created")
    elif resp.status_code == 400 and "already registered" in resp.text:
        log_pass("User Registration", "User already exists (acceptable)")
    else:
        log_fail("User Registration", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("User Registration", str(e))

# Test 3: User Login
log_info("\nTEST 3: User Login")
session = requests.Session()
try:
    payload = {
        "email": "candidate@test.com",
        "password": "candidate123"
    }
    resp = session.post(f"{BASE_URL}/api/auth/login", json=payload, timeout=10)
    if resp.status_code == 200:
        data = resp.json()
        if "user" in data and data["user"].get("role") == "candidate":
            log_pass("User Login", f"Logged in as candidate, ID: {data['user'].get('id')}")
        else:
            log_fail("User Login", "Missing user data in response")
    elif resp.status_code == 401:
        log_fail("User Login", "Invalid credentials - test user may not exist")
    else:
        log_fail("User Login", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("User Login", str(e))

# Test 4: Auth Check (Me endpoint)
log_info("\nTEST 4: Auth Check (/auth/me)")
try:
    resp = session.get(f"{BASE_URL}/api/auth/me", timeout=5)
    if resp.status_code == 200:
        data = resp.json()
        if data.get("email") == "candidate@test.com":
            log_pass("Auth Check", f"Authenticated as {data.get('email')}")
        else:
            log_fail("Auth Check", f"Wrong user: {data.get('email')}")
    elif resp.status_code == 401:
        log_fail("Auth Check", "Not authenticated - session not working")
    else:
        log_fail("Auth Check", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("Auth Check", str(e))

# Test 5: Candidate Dashboard
log_info("\nTEST 5: Candidate Dashboard")
try:
    resp = session.get(f"{BASE_URL}/api/candidate/dashboard", timeout=5)
    if resp.status_code == 200:
        data = resp.json()
        if "stats" in data:
            log_pass("Candidate Dashboard", f"Stats: {data.get('stats', {})}")
        else:
            log_fail("Candidate Dashboard", "Missing stats in response")
    elif resp.status_code == 403:
        log_fail("Candidate Dashboard", "Access denied - role check issue")
    else:
        log_fail("Candidate Dashboard", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("Candidate Dashboard", str(e))

# Test 6: Job Listings
log_info("\nTEST 6: Job Listings")
try:
    resp = session.get(f"{BASE_URL}/api/jobs", timeout=5)
    if resp.status_code == 200:
        data = resp.json()
        if isinstance(data, list) or (isinstance(data, dict) and "data" in data):
            jobs = data if isinstance(data, list) else data.get("data", [])
            log_pass("Job Listings", f"Found {len(jobs)} jobs")
        else:
            log_fail("Job Listings", "Unexpected response format")
    else:
        log_fail("Job Listings", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("Job Listings", str(e))

# Test 7: Get Candidate Applications
log_info("\nTEST 7: Candidate Applications")
try:
    resp = session.get(f"{BASE_URL}/api/candidate/applications", timeout=5)
    if resp.status_code == 200:
        data = resp.json()
        if isinstance(data, list):
            log_pass("Candidate Applications", f"Found {len(data)} applications")
        else:
            log_fail("Candidate Applications", f"Unexpected format: {type(data)}")
    else:
        log_fail("Candidate Applications", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("Candidate Applications", str(e))

# Test 8: HR Login
log_info("\nTEST 8: HR Login")
hr_session = requests.Session()
try:
    payload = {
        "email": "hr@hr.com",
        "password": "hr123"
    }
    resp = hr_session.post(f"{BASE_URL}/api/auth/login", json=payload, timeout=10)
    if resp.status_code == 200:
        data = resp.json()
        if data.get("user", {}).get("role") == "hr":
            log_pass("HR Login", "HR user authenticated successfully")
        else:
            log_fail("HR Login", f"Wrong role: {data.get('user', {}).get('role')}")
    else:
        log_fail("HR Login", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("HR Login", str(e))

# Test 9: HR Dashboard
log_info("\nTEST 9: HR Dashboard")
try:
    resp = hr_session.get(f"{BASE_URL}/api/hr/dashboard", timeout=5)
    if resp.status_code == 200:
        data = resp.json()
        if "stats" in data:
            log_pass("HR Dashboard", f"Stats: {data.get('stats', {})}")
        else:
            log_fail("HR Dashboard", "Missing stats")
    elif resp.status_code == 403:
        log_fail("HR Dashboard", "Access denied")
    else:
        log_fail("HR Dashboard", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("HR Dashboard", str(e))

# Test 10: HR Candidates List
log_info("\nTEST 10: HR Candidates List")
try:
    resp = hr_session.get(f"{BASE_URL}/api/hr/candidates", timeout=5)
    if resp.status_code == 200:
        data = resp.json()
        if isinstance(data, list):
            log_pass("HR Candidates", f"Found {len(data)} candidates")
        else:
            log_fail("HR Candidates", "Unexpected format")
    else:
        log_fail("HR Candidates", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("HR Candidates", str(e))

# Test 11: Admin Login
log_info("\nTEST 11: Admin Login")
admin_session = requests.Session()
try:
    payload = {
        "email": "admin@hr.com",
        "password": "admin123"
    }
    resp = admin_session.post(f"{BASE_URL}/api/auth/login", json=payload, timeout=10)
    if resp.status_code == 200:
        data = resp.json()
        if data.get("user", {}).get("role") == "admin":
            log_pass("Admin Login", "Admin authenticated successfully")
        else:
            log_fail("Admin Login", f"Wrong role: {data.get('user', {}).get('role')}")
    else:
        log_fail("Admin Login", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("Admin Login", str(e))

# Test 12: Admin Dashboard
log_info("\nTEST 12: Admin Dashboard")
try:
    resp = admin_session.get(f"{BASE_URL}/api/admin/dashboard", timeout=5)
    if resp.status_code == 200:
        data = resp.json()
        if "stats" in data:
            log_pass("Admin Dashboard", f"Stats: {data.get('stats', {})}")
        else:
            log_fail("Admin Dashboard", "Missing stats")
    else:
        log_fail("Admin Dashboard", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("Admin Dashboard", str(e))

# Test 13: Admin Users List
log_info("\nTEST 13: Admin Users List")
try:
    resp = admin_session.get(f"{BASE_URL}/api/admin/users", timeout=5)
    if resp.status_code == 200:
        data = resp.json()
        if isinstance(data, list):
            log_pass("Admin Users", f"Found {len(data)} users")
        else:
            log_fail("Admin Users", "Unexpected format")
    else:
        log_fail("Admin Users", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("Admin Users", str(e))

# Test 14: Chatbot
log_info("\nTEST 14: Chatbot")
try:
    payload = {"message": "Hello, what jobs are available?"}
    resp = session.post(f"{BASE_URL}/api/chatbot/message", json=payload, timeout=10)
    if resp.status_code == 200:
        data = resp.json()
        if "response" in data:
            log_pass("Chatbot", f"Got response: {data['response'][:50]}...")
        else:
            log_fail("Chatbot", "No response field")
    else:
        log_fail("Chatbot", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("Chatbot", str(e))

# Test 15: Logout
log_info("\nTEST 15: Logout")
try:
    resp = session.post(f"{BASE_URL}/api/auth/logout", timeout=5)
    if resp.status_code == 200:
        # Try to access protected endpoint after logout
        check = session.get(f"{BASE_URL}/api/auth/me", timeout=5)
        if check.status_code == 401:
            log_pass("Logout", "Session properly invalidated")
        else:
            log_fail("Logout", f"Still authenticated after logout (HTTP {check.status_code})")
    else:
        log_fail("Logout", f"HTTP {resp.status_code}: {resp.text}")
except Exception as e:
    log_fail("Logout", str(e))

# Print Summary
print("\n" + "="*70)
print(f"{Colors.BLUE}COMPREHENSIVE TEST RESULTS{Colors.END}")
print("="*70)
print(f"{Colors.GREEN}Passed: {len(results['passed'])}{Colors.END}")
print(f"{Colors.RED}Failed: {len(results['failed'])}{Colors.END}")
print(f"Success Rate: {len(results['passed'])/(len(results['passed'])+len(results['failed']))*100:.1f}%")

if results['failed']:
    print(f"\n{Colors.RED}FAILED FEATURES:{Colors.END}")
    for issue in results['issues']:
        print(f"  - {issue['feature']}: {issue['reason']}")

print("="*70)

# Save results to file
with open('feature_test_results.json', 'w') as f:
    json.dump(results, f, indent=2)
print("\nResults saved to feature_test_results.json")
