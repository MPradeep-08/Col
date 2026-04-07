import urllib.request
import json

url = 'http://127.0.0.1:8001/interview/schedule'
# Sending a minimal payload to see exactly what the backend rejects
payload = {"candidate_id": 1, "scheduled_at": "2026-03-20T10:00:00Z"} 
data = json.dumps(payload).encode('utf-8')
req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json', 'accept': 'application/json'}, method='POST')

print(f"--- STEP 2: DIAGNOSING MISSING FIELDS ON PORT 8001 ---")
try:
    with urllib.request.urlopen(req) as response:
        print(f"Status: {response.getcode()}")
        print(f"Response: {response.read().decode()}")
except urllib.error.HTTPError as e:
    print(f"Status: {e.code}")
    error_body = e.read().decode()
    print(f"Raw Error Response: {error_body}")
    try:
        error_json = json.loads(error_body)
        print("\nMISSING FIELDS:")
        for err in error_json.get('detail', []):
            field = ".".join([str(loc) for loc in err['loc'] if loc != 'body'])
            msg = err.get('msg', 'field required')
            print(f"  FIELD: {field} | ERROR: {msg}")
    except Exception as parse_err:
        print(f"Failed to parse error JSON: {parse_err}")
except Exception as e:
    print(f"Unexpected Error: {e}")
