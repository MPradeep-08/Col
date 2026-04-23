import requests
import json
from datetime import datetime, timedelta

BASE_URL = "http://localhost:8000/api"

def test_hr_and_employee_workflow():
    session = requests.Session()
    
    # 1. Login as Admin
    print("1. Logging in as Admin...")
    res = session.post(f"{BASE_URL}/auth/login", json={"email": "admin@hr.com", "password": "Admin123!"})
    if res.status_code != 200:
        print(f"FAIL: Admin login failed. {res.text}")
        return
    print("PASS: Admin login successful.")

    # 2. Get a candidate to onboard
    print("2. Finding a candidate to onboard...")
    res = session.get(f"{BASE_URL}/admin/users")
    users = res.json()
    candidate = next((u for u in users if u['role'] == 'candidate'), None)
    
    if not candidate:
        print("FAIL: No candidate found to onboard.")
        return
    candidate_id = candidate['id']
    print(f"PASS: Found candidate {candidate['email']} (ID: {candidate_id})")

    # 3. Onboard Candidate as Employee
    print(f"3. Onboarding candidate {candidate_id} as Senior Engineer...")
    onboard_payload = {
        "user_id": candidate_id,
        "department": "Engineering",
        "position": "Senior Software Engineer",
        "salary": 120000.0,
        "hire_date": datetime.utcnow().isoformat()
    }
    res = session.post(f"{BASE_URL}/employee/onboard", json=onboard_payload)
    if res.status_code == 200:
        print("PASS: Candidate onboarded successfully.")
    else:
        print(f"FAIL: Onboarding failed. {res.text}")
        return

    # 4. Login as the new Employee
    print("4. Logging in as new Employee...")
    e_session = requests.Session()
    res = e_session.post(f"{BASE_URL}/auth/login", json={"email": candidate['email'], "password": "Test@123"})
    if res.status_code != 200:
        print(f"FAIL: Employee login failed. {res.text}")
        return
    print("PASS: Employee login successful.")

    # 5. Check Employee Dashboard
    print("5. Checking Employee Dashboard...")
    res = e_session.get(f"{BASE_URL}/employee/dashboard")
    if res.status_code == 200:
        data = res.json()
        print(f"PASS: Dashboard data received. Dept: {data['employee']['department']}")
    else:
        print(f"FAIL: Could not fetch employee dashboard. {res.text}")

    # 6. Request Leave
    print("6. Submitting Leave Request...")
    leave_payload = {
        "leave_type": "Vacation",
        "start_date": (datetime.utcnow() + timedelta(days=5)).isoformat(),
        "end_date": (datetime.utcnow() + timedelta(days=7)).isoformat(),
        "reason": "Family trip"
    }
    res = e_session.post(f"{BASE_URL}/employee/leave/request", json=leave_payload)
    if res.status_code == 200:
        print(f"PASS: Leave request submitted. Working days: {res.json().get('working_days')}")
    else:
        print(f"FAIL: Leave request failed. {res.text}")

    # 7. Check Payslip
    print("7. Checking Payslip...")
    res = e_session.get(f"{BASE_URL}/employee/me/payslip")
    if res.status_code == 200:
        payslip = res.json()
        print(f"PASS: Payslip received. Net Salary: {payslip['salary_details']['net_salary']}")
    else:
        print(f"FAIL: Could not fetch payslip. {res.text}")

    # 8. Check System Analytics (Admin Only)
    print("8. Checking System Analytics...")
    res = session.get(f"{BASE_URL}/admin/analytics")
    if res.status_code == 200:
        analytics = res.json()
        print(f"PASS: Analytics received. Total Hired: {analytics['stats']['hired']}")
    else:
        print(f"FAIL: Could not fetch analytics. {res.text}")

    # 9. Check Cache Metrics
    print("9. Checking Cache Metrics...")
    res = session.get(f"{BASE_URL}/admin/cache-metrics")
    if res.status_code == 200:
        print(f"PASS: Cache Metrics: {res.json().get('hit_ratio')}")
    else:
        print(f"FAIL: Could not fetch cache metrics. {res.text}")

    # 10. Check System Status
    print("10. Checking System Status...")
    res = session.get(f"{BASE_URL}/admin/system-status")
    if res.status_code == 200:
        status = res.json()
        print(f"PASS: DB Connected: {status['database']['connected']}, AI Configured: {status['ai_features']['configured']}")
    else:
        print(f"FAIL: Could not fetch system status. {res.text}")

    # 11. Testing AI Chatbot
    print("11. Testing AI Chatbot...")
    chat_payload = {"message": "Tell me about my leave balance"}
    res = e_session.post(f"{BASE_URL}/chatbot/message", json=chat_payload)
    if res.status_code == 200:
        data = res.json()
        print(f"PASS: Chatbot response: {data['data']['response'][:100]}...")
    else:
        print(f"FAIL: Chatbot failed. {res.text}")

    # 12. Check Audit Logs (Admin)
    print("12. Verifying Audit Logs...")
    res = session.get(f"{BASE_URL}/admin/audit-logs")
    if res.status_code == 200:
        logs = res.json()
        print(f"PASS: Audit logs fetched. Count: {len(logs)}. Latest action: {logs[0]['action']}")
    else:
        print(f"FAIL: Could not fetch audit logs. {res.text}")

if __name__ == "__main__":
    test_hr_and_employee_workflow()
