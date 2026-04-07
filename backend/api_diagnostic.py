import urllib.request
import json

url = 'http://127.0.0.1:8001/interview/schedule'
payload = {} # Empty payload to trigger validation errors
data = json.dumps(payload).encode('utf-8')
req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json', 'accept': 'application/json'}, method='POST')

print(f"Hitting {url} with empty payload...")
try:
    with urllib.request.urlopen(req) as response:
        print(f"Status: {response.getcode()}")
        print(f"Response: {response.read().decode()}")
except urllib.error.HTTPError as e:
    print(f"Status: {e.code}")
    error_body = e.read().decode()
    print(f"Response: {error_body}")
    try:
        error_json = json.loads(error_body)
        missing_fields = [err['loc'][-1] for err in error_json.get('detail', []) if err['type'] == 'missing' or err['type'] == 'value_error.missing']
        print(f"\nEXACT MISSING FIELDS: {missing_fields}")
    except:
        pass
except Exception as e:
    print(f"Error: {e}")
