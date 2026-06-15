import urllib.request
import urllib.error
import json
import time

API_BASE = "http://127.0.0.1:8000"

def make_request(url, data=None, headers=None, method="GET"):
    if headers is None:
        headers = {}
    
    req_data = None
    if data:
        req_data = json.dumps(data).encode('utf-8')
        headers["Content-Type"] = "application/json"
        
    req = urllib.request.Request(f"{API_BASE}{url}", data=req_data, headers=headers, method=method)
    
    try:
        with urllib.request.urlopen(req) as response:
            return json.loads(response.read().decode('utf-8')), response.code
    except urllib.error.HTTPError as e:
        try:
            err_data = json.loads(e.read().decode('utf-8'))
            detail = err_data.get("detail", str(e))
        except Exception:
            detail = str(e)
        return {"error": detail}, e.code
    except Exception as e:
        return {"error": str(e)}, 500

def run_tests():
    print("Starting backend tests...")
    
    # 1. Register a test user
    email = f"test_{int(time.time())}@analyzer.com"
    user_data = {
        "name": "Test User",
        "email": email,
        "password": "testpassword123"
    }
    
    print(f"\n1. Registering user: {email}")
    res, status = make_request("/auth/register", data=user_data, method="POST")
    print(f"Status: {status}, Response: {res}")
    assert status == 201, "Registration failed"
    
    # 2. Login user
    login_data = {
        "email": email,
        "password": "testpassword123"
    }
    print("\n2. Logging in...")
    res, status = make_request("/auth/login", data=login_data, method="POST")
    print(f"Status: {status}, Response: {res}")
    assert status == 200, "Login failed"
    
    token = res.get("access_token")
    headers = {"Authorization": f"Bearer {token}"}
    
    # 3. Analyze a small public repository
    # We will use 'github/gitignore' as it is a small public repository containing gitignore files
    repo_data = {
        "repo_url": "https://github.com/github/gitignore",
        "project_name": "GitHub Gitignore Repository"
    }
    print("\n3. Analyzing repository 'github/gitignore'...")
    res, status = make_request("/repo/analyze", data=repo_data, headers=headers, method="POST")
    print(f"Status: {status}, Response: {res}")
    assert status == 201, "Repository analysis failed"
    
    project_id = res.get("id")
    
    # 4. Fetch user projects list
    print("\n4. Fetching user projects...")
    res, status = make_request("/repo/projects", headers=headers)
    print(f"Status: {status}, Total Projects Found: {len(res)}")
    assert status == 200, "Fetching projects list failed"
    assert len(res) >= 1, "Project was not added to the user's project list"
    
    # 5. Fetch project details
    print(f"\n5. Fetching project details for project ID: {project_id}...")
    res, status = make_request(f"/repo/projects/{project_id}", headers=headers)
    print(f"Status: {status}")
    print(f"Project Name: {res.get('project_name')}")
    print(f"Detected Stack: {res.get('tech_stack')}")
    print(f"Total Files Indexed: {len(res.get('files', []))}")
    print(f"README Preview (first 100 chars): {res.get('readme_content', '')[:100]}...")
    assert status == 200, "Fetching project details failed"
    
    print("\nAll integration tests passed successfully!")

if __name__ == "__main__":
    # Give the backend server a moment to make sure it is up
    time.sleep(1)
    run_tests()
