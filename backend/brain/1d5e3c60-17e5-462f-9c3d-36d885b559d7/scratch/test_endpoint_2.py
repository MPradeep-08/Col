import sys
import os
sys.path.append(os.path.join(os.getcwd(), "backend"))
from app.main import app
from fastapi.testclient import TestClient

client = TestClient(app)
response = client.post("/api/candidate/upload-resume")
print(f"Status: {response.status_code}")
print(f"Body: {response.json()}")
