import requests

BASE_URL = "http://127.0.0.1:8000/api"

def get_admin_token():
    res = requests.post(f"{BASE_URL}/auth/login", json={"email": "test_admin@test.com", "password": "PassWord123!"})
    return res.cookies.get("access_token")

token = get_admin_token()
if token:
    res = requests.get(f"{BASE_URL}/admin/cache-metrics", cookies={"access_token": token})
    print(res.json())
else:
    print("Failed to get admin token")
