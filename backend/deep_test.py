import requests
import time
import concurrent.futures

BASE_URL = "http://localhost:8000/api"

def test_duplicate_registration():
    print("Testing duplicate registration...")
    payload = {
        "full_name": "Test User",
        "email": "duplicate@test.com",
        "password": "Password123!",
        "role": "candidate"
    }
    # First attempt
    requests.post(f"{BASE_URL}/auth/register", json=payload)
    # Second attempt
    res = requests.post(f"{BASE_URL}/auth/register", json=payload)
    if res.status_code == 400:
        print("PASS: Duplicate email correctly blocked.")
    else:
        print(f"FAIL: Duplicate email allowed (Status: {res.status_code})")

def test_rate_limiting():
    print("Testing rate limiting on login...")
    payload = {"email": "admin@hr.com", "password": "wrong-password"}
    count = 0
    for i in range(15):
        res = requests.post(f"{BASE_URL}/auth/login", json=payload)
        if res.status_code == 429:
            print(f"PASS: Rate limit triggered after {i+1} requests.")
            return
        count += 1
    print(f"FAIL: Rate limit not triggered after {count} requests.")

def test_unauthorized_access():
    print("Testing unauthorized access to admin dashboard...")
    res = requests.get(f"{BASE_URL}/admin/analytics")
    if res.status_code == 401:
        print("PASS: Unauthorized access blocked.")
    else:
        print(f"FAIL: Unauthorized access allowed (Status: {res.status_code})")

def test_cross_candidate_data_leak():
    print("Testing cross-candidate data leakage...")
    # This requires two users. We'll simulate by trying to fetch interview for ID 9999
    # which shouldn't belong to a new user.
    # In a real test, we'd log in as User A and try to fetch User B's ID.
    session = requests.Session()
    # Login as a test candidate first
    session.post(f"{BASE_URL}/auth/login", json={"email": "john@example.com", "password": "password123"})
    res = session.get(f"{BASE_URL}/interview/9999") # Assuming 9999 is not theirs
    if res.status_code in [403, 404]:
        print("PASS: Cross-user data access prevented.")
    else:
        print(f"FAIL: Cross-user data access allowed or wrong error (Status: {res.status_code})")

if __name__ == "__main__":
    test_duplicate_registration()
    test_unauthorized_access()
    test_cross_candidate_data_leak()
    # test_rate_limiting() # Run this last as it might block other tests
