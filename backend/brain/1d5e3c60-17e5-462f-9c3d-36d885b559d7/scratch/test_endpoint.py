import sys
import os
sys.path.append(os.path.join(os.getcwd(), "backend"))
from app.main import app
from fastapi.testclient import TestClient

client = TestClient(app)
response = client.get("/api/interview/questions/1")
print(f"Status: {response.status_code}")
print(f"Body: {response.json()}")
