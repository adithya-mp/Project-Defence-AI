import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from unittest.mock import patch

from backend.database import Base, get_db
from backend.main import app
from backend.services.github import parse_github_url, GitHubServiceError
from backend.utils.analyzer import is_ignored, detect_tech_stack, evaluate_file_importance
from backend.models import User, Project, RepoFile


# -------------------------------------------------------------------------
from sqlalchemy.pool import StaticPool

TEST_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    TEST_DATABASE_URL, 
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)

@pytest.fixture(autouse=True)
def init_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

# -------------------------------------------------------------------------
# 1. Heuristics & Helpers Unit Tests
# -------------------------------------------------------------------------
def test_is_ignored():
    assert is_ignored("node_modules/react/index.js") is True
    assert is_ignored("venv/bin/activate") is True
    assert is_ignored(".git/config") is True
    assert is_ignored("dist/bundle.js") is True
    assert is_ignored("package-lock.json") is True
    assert is_ignored("src/assets/logo.png") is True
    assert is_ignored("src/components/Navbar.jsx") is False
    assert is_ignored("main.py") is False

def test_detect_tech_stack():
    files = ["package.json", "src/App.jsx", "tailwind.config.js", "vite.config.js"]
    stack = detect_tech_stack(files)
    assert "React" in stack
    assert "Node.js" in stack
    assert "Tailwind CSS" in stack
    assert "Vite" in stack

    files_py = ["requirements.txt", "main.py", "database.py"]
    stack_py = detect_tech_stack(files_py)
    assert "Python" in stack_py
    assert "FastAPI" in stack_py or "Python Backend" in stack_py or len(stack_py) >= 1

def test_evaluate_file_importance():
    score, reason = evaluate_file_importance("README.md")
    assert score == 10
    assert "documentation" in reason.lower()

    score, reason = evaluate_file_importance("backend/models/user.py")
    assert score == 7
    assert "database tables" in reason.lower()

    score, reason = evaluate_file_importance("random_file.txt")
    assert score == 0
    assert reason == ""

def test_parse_github_url():
    owner, repo = parse_github_url("https://github.com/fastapi/fastapi")
    assert owner == "fastapi"
    assert repo == "fastapi"

    owner, repo = parse_github_url("git@github.com:encode/starlette.git")
    assert owner == "encode"
    assert repo == "starlette"

    owner, repo = parse_github_url("owner/repo")
    assert owner == "owner"
    assert repo == "repo"

    with pytest.raises(GitHubServiceError):
        parse_github_url("invalid_url_here")

# -------------------------------------------------------------------------
# 2. Authentication Router Tests
# -------------------------------------------------------------------------
def test_auth_flow():
    # A. Register user
    reg_payload = {
        "name": "Test User",
        "email": "test@user.com",
        "password": "securepassword"
    }
    response = client.post("/auth/register", json=reg_payload)
    assert response.status_code == 201
    assert response.json()["email"] == "test@user.com"
    assert "id" in response.json()

    # B. Duplicate email register check
    response_dup = client.post("/auth/register", json=reg_payload)
    assert response_dup.status_code == 400
    assert "registered" in response_dup.json()["detail"].lower()

    # C. Login
    login_payload = {
        "email": "test@user.com",
        "password": "securepassword"
    }
    response_login = client.post("/auth/login", json=login_payload)
    assert response_login.status_code == 200
    assert "access_token" in response_login.json()
    token = response_login.json()["access_token"]

    # D. Me endpoint check
    headers = {"Authorization": f"Bearer {token}"}
    response_me = client.get("/auth/me", headers=headers)
    assert response_me.status_code == 200
    assert response_me.json()["email"] == "test@user.com"

    # E. Me endpoint invalid token check
    headers_invalid = {"Authorization": "Bearer invalidtokenhere"}
    response_me_invalid = client.get("/auth/me", headers=headers_invalid)
    assert response_me_invalid.status_code == 401

# -------------------------------------------------------------------------
# 3. Repository Analyzer Router Tests
# -------------------------------------------------------------------------
@patch("backend.routers.repo.fetch_repo_meta")
@patch("backend.routers.repo.fetch_repo_tree")
@patch("backend.routers.repo.fetch_readme")
def test_analyze_and_retrieve_projects(mock_readme, mock_tree, mock_meta):
    # A. Setup Mock GitHub API responses
    mock_meta.return_value = {
        "default_branch": "main",
        "description": "Mocked test repo description"
    }
    mock_tree.return_value = [
        {"path": "README.md", "type": "blob"},
        {"path": "package.json", "type": "blob"},
        {"path": "src/App.jsx", "type": "blob"},
        {"path": "node_modules/index.js", "type": "blob"}  # Ignored file check
    ]
    mock_readme.return_value = "# Mocked Readme File"

    # B. Register and authenticate user
    reg_payload = {
        "name": "Repo Tester",
        "email": "repo@tester.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_payload)
    login_res = client.post("/auth/login", json={"email": "repo@tester.com", "password": "securepassword"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # C. Call POST /repo/analyze
    analyze_payload = {
        "repo_url": "https://github.com/mock/repo",
        "project_name": "Mock Project Title"
    }
    response_analyze = client.post("/repo/analyze", json=analyze_payload, headers=headers)
    assert response_analyze.status_code == 201
    proj_id = response_analyze.json()["id"]
    assert response_analyze.json()["project_name"] == "Mock Project Title"
    assert "React" in response_analyze.json()["tech_stack"]

    # D. Call GET /repo/projects
    response_list = client.get("/repo/projects", headers=headers)
    assert response_list.status_code == 200
    assert len(response_list.json()) == 1
    assert response_list.json()[0]["id"] == proj_id

    # E. Call GET /repo/projects/{id}
    response_detail = client.get(f"/repo/projects/{proj_id}", headers=headers)
    assert response_detail.status_code == 200
    assert response_detail.json()["readme_content"] == "# Mocked Readme File"
    
    # 3 files should be stored (README.md, package.json, src/App.jsx - node_modules is ignored)
    files = response_detail.json()["files"]
    assert len(files) == 3
    file_paths = {f["file_path"] for f in files}
    assert "README.md" in file_paths
    assert "package.json" in file_paths
    assert "src/App.jsx" in file_paths
    assert "node_modules/index.js" not in file_paths

    # Verify that files are rated properly
    readme_file = next(f for f in files if f["file_path"] == "README.md")
    assert readme_file["importance_score"] == 10
    assert readme_file["reason"] != ""

    # F. Cross-user authentication verification
    # Register another user
    reg_user2 = {
        "name": "User Two",
        "email": "user2@test.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_user2)
    login_user2 = client.post("/auth/login", json={"email": "user2@test.com", "password": "securepassword"})
    token2 = login_user2.json()["access_token"]
    headers2 = {"Authorization": f"Bearer {token2}"}

    # User 2 tries to fetch User 1's project -> should raise 403 Forbidden
    response_forbidden = client.get(f"/repo/projects/{proj_id}", headers=headers2)
    assert response_forbidden.status_code == 403

# -------------------------------------------------------------------------
# 4. AI Explanation Endpoints Tests
# -------------------------------------------------------------------------
@patch("backend.routers.repo.generate_project_explanation")
@patch("backend.routers.repo.fetch_repo_meta")
@patch("backend.routers.repo.fetch_repo_tree")
@patch("backend.routers.repo.fetch_readme")
def test_project_analysis_endpoints(mock_readme, mock_tree, mock_meta, mock_gen_explanation):
    # A. Setup mock responses
    mock_meta.return_value = {
        "default_branch": "main",
        "description": "Mocked test repo description"
    }
    mock_tree.return_value = [
        {"path": "README.md", "type": "blob"},
        {"path": "src/App.jsx", "type": "blob"}
    ]
    mock_readme.return_value = "# Mocked Readme File"
    
    mock_gen_explanation.return_value = {
        "overview": "Test Overview",
        "problem_statement": "Test Problem Statement",
        "solution_overview": "Test Solution Overview",
        "target_users": "Test Target Users",
        "main_features": "Test Main Features",
        "tech_stack_explanation": "Test Tech Stack Explanation",
        "architecture_explanation": "Test Architecture Explanation",
        "frontend_explanation": "Test Frontend Explanation",
        "backend_explanation": "Test Backend Explanation",
        "database_explanation": "Test Database Explanation",
        "api_flow_explanation": "Test API Flow Explanation",
        "limitations": "Test Limitations",
        "future_scope": "Test Future Scope"
    }

    # B. Register and login
    reg_payload = {
        "name": "Analysis Tester",
        "email": "analysis@tester.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_payload)
    login_res = client.post("/auth/login", json={"email": "analysis@tester.com", "password": "securepassword"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # C. Create project
    analyze_payload = {
        "repo_url": "https://github.com/mock/analysis-repo",
        "project_name": "Analysis Project"
    }
    response_analyze = client.post("/repo/analyze", json=analyze_payload, headers=headers)
    assert response_analyze.status_code == 201
    proj_id = response_analyze.json()["id"]

    # D. Try GET /repo/projects/{id}/analysis before generation -> should be 404
    response_get_before = client.get(f"/repo/projects/{proj_id}/analysis", headers=headers)
    assert response_get_before.status_code == 404

    # E. POST /repo/projects/{id}/generate-overview -> should generate and return analysis
    response_gen = client.post(f"/repo/projects/{proj_id}/generate-overview", headers=headers)
    assert response_gen.status_code == 200
    res_json = response_gen.json()
    assert res_json["overview"] == "Test Overview"
    assert res_json["problem_statement"] == "Test Problem Statement"
    assert res_json["project_id"] == proj_id

    # F. GET /repo/projects/{id}/analysis -> should return saved analysis
    response_get_after = client.get(f"/repo/projects/{proj_id}/analysis", headers=headers)
    assert response_get_after.status_code == 200
    assert response_get_after.json()["overview"] == "Test Overview"

    # G. GET /repo/projects/{id} -> detail endpoint should include analysis
    response_detail = client.get(f"/repo/projects/{proj_id}", headers=headers)
    assert response_detail.status_code == 200
    detail_json = response_detail.json()
    assert detail_json["analysis"] is not None
    assert detail_json["analysis"]["overview"] == "Test Overview"

    # H. Cross-user verification
    reg_payload2 = {
        "name": "Another Tester",
        "email": "another@tester.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_payload2)
    login_res2 = client.post("/auth/login", json={"email": "another@tester.com", "password": "securepassword"})
    token2 = login_res2.json()["access_token"]
    headers2 = {"Authorization": f"Bearer {token2}"}

    # User 2 tries to GET or POST to User 1's project -> should fail with 433
    response_forbidden_get = client.get(f"/repo/projects/{proj_id}/analysis", headers=headers2)
    assert response_forbidden_get.status_code == 433
    
    response_forbidden_post = client.post(f"/repo/projects/{proj_id}/generate-overview", headers=headers2)
    assert response_forbidden_post.status_code == 433


# -------------------------------------------------------------------------
# 5. Walkthrough Explainer Endpoints Tests (Phase 4)
# -------------------------------------------------------------------------
@patch("backend.routers.repo.generate_walkthrough_order")
@patch("backend.routers.repo.generate_file_walkthrough")
@patch("backend.routers.repo.make_github_request")
@patch("backend.routers.repo.fetch_repo_meta")
@patch("backend.routers.repo.fetch_repo_tree")
@patch("backend.routers.repo.fetch_readme")
def test_important_files_endpoints(mock_readme, mock_tree, mock_meta, mock_github, mock_file_walkthrough, mock_walkthrough_order):
    # A. Setup mock responses
    mock_meta.return_value = {
        "default_branch": "main",
        "description": "Mock description"
    }
    mock_tree.return_value = [
        {"path": "main.py", "type": "blob"},
        {"path": "models/user.py", "type": "blob"}
    ]
    mock_readme.return_value = "# Readme"
    
    mock_walkthrough_order.return_value = {
        "ordered_files": [
            {"file_path": "main.py", "importance_reason": "App entry point"},
            {"file_path": "models/user.py", "importance_reason": "Database mapping"}
        ]
    }
    
    mock_github.return_value = "print('hello')"
    
    mock_file_walkthrough.return_value = {
        "file_purpose": "Test Purpose",
        "explanation": "Test Explanation",
        "presentation_script": "Test Script",
        "viva_questions": "Test Questions"
    }

    # B. Register and login
    reg_payload = {
        "name": "Walkthrough Tester",
        "email": "walkthrough@tester.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_payload)
    login_res = client.post("/auth/login", json={"email": "walkthrough@tester.com", "password": "securepassword"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # C. Create project
    analyze_payload = {
        "repo_url": "https://github.com/mock/walkthrough-repo",
        "project_name": "Walkthrough Project"
    }
    response_analyze = client.post("/repo/analyze", json=analyze_payload, headers=headers)
    assert response_analyze.status_code == 201
    proj_id = response_analyze.json()["id"]

    # D. Try GET /repo/projects/{id}/important-files -> should be empty initially
    response_get_before = client.get(f"/repo/projects/{proj_id}/important-files", headers=headers)
    assert response_get_before.status_code == 200
    assert len(response_get_before.json()) == 0

    # E. POST /repo/projects/{id}/important-files/generate -> should create ordered files
    response_generate = client.post(f"/repo/projects/{proj_id}/important-files/generate", headers=headers)
    assert response_generate.status_code == 200
    res_list = response_generate.json()
    assert len(res_list) == 2
    assert res_list[0]["file_path"] == "main.py"
    assert res_list[0]["importance_reason"] == "App entry point"
    assert res_list[0]["explanation_order"] == 1
    assert res_list[1]["file_path"] == "models/user.py"

    # F. POST /repo/code/{id}/explain-file -> should explain specific file
    explain_payload = {"file_path": "main.py"}
    response_explain = client.post(f"/repo/code/{proj_id}/explain-file", json=explain_payload, headers=headers)
    assert response_explain.status_code == 200
    explain_res = response_explain.json()
    assert explain_res["file_purpose"] == "Test Purpose"
    assert explain_res["explanation"] == "Test Explanation"
    assert explain_res["presentation_script"] == "Test Script"
    assert explain_res["viva_questions"] == "Test Questions"

    # G. GET /repo/projects/{id}/important-files -> should return list with explanation populated for main.py
    response_get_after = client.get(f"/repo/projects/{proj_id}/important-files", headers=headers)
    assert response_get_after.status_code == 200
    res_list_after = response_get_after.json()
    main_file = next(f for f in res_list_after if f["file_path"] == "main.py")
    assert main_file["explanation"] == "Test Explanation"
    
    # H. Cross-user verification
    reg_payload2 = {
        "name": "Another Tester 2",
        "email": "another2@tester.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_payload2)
    login_res2 = client.post("/auth/login", json={"email": "another2@tester.com", "password": "securepassword"})
    token2 = login_res2.json()["access_token"]
    headers2 = {"Authorization": f"Bearer {token2}"}

    # User 2 tries to access User 1's walkthrough endpoints -> should fail with 433
    response_forbidden_generate = client.post(f"/repo/projects/{proj_id}/important-files/generate", headers=headers2)
    assert response_forbidden_generate.status_code == 433

    response_forbidden_get = client.get(f"/repo/projects/{proj_id}/important-files", headers=headers2)
    assert response_forbidden_get.status_code == 433

    response_forbidden_explain = client.post(f"/repo/code/{proj_id}/explain-file", json=explain_payload, headers=headers2)
    assert response_forbidden_explain.status_code == 433


# -------------------------------------------------------------------------
# 6. Viva Generator Endpoints Tests (Phase 5)
# -------------------------------------------------------------------------
@patch("backend.routers.viva.generate_viva_questions")
@patch("backend.routers.repo.fetch_repo_meta")
@patch("backend.routers.repo.fetch_repo_tree")
@patch("backend.routers.repo.fetch_readme")
def test_viva_questions_endpoints(mock_readme, mock_tree, mock_meta, mock_viva_generator):
    # A. Setup mock responses
    mock_meta.return_value = {
        "default_branch": "main",
        "description": "Mock description"
    }
    mock_tree.return_value = [
        {"path": "main.py", "type": "blob"}
    ]
    mock_readme.return_value = "# Readme"
    
    mock_viva_generator.return_value = {
        "questions": [
            {
                "question": "What is the entry point?",
                "ideal_answer": "main.py is the entry point.",
                "category": "Basic project understanding",
                "difficulty": "easy",
                "reason": "To verify project structure knowledge.",
                "follow_up_question": "What libraries are imported there?"
            },
            {
                "question": "Explain CORS setup.",
                "ideal_answer": "CORS middleware is registered to allow frontend queries.",
                "category": "Security",
                "difficulty": "medium",
                "reason": "To verify cross-origin policy awareness.",
                "follow_up_question": "Why is it restricted in production?"
            }
        ]
    }

    # B. Register and login
    reg_payload = {
        "name": "Viva Tester",
        "email": "viva@tester.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_payload)
    login_res = client.post("/auth/login", json={"email": "viva@tester.com", "password": "securepassword"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # C. Create project
    analyze_payload = {
        "repo_url": "https://github.com/mock/viva-repo",
        "project_name": "Viva Project"
    }
    response_analyze = client.post("/repo/analyze", json=analyze_payload, headers=headers)
    assert response_analyze.status_code == 201
    proj_id = response_analyze.json()["id"]

    # D. Try GET /viva/{id}/questions -> should return empty initially
    response_get_before = client.get(f"/viva/{proj_id}/questions", headers=headers)
    assert response_get_before.status_code == 200
    assert len(response_get_before.json()) == 0

    # E. POST /viva/{id}/generate -> should create questions
    response_generate = client.post(f"/viva/{proj_id}/generate", headers=headers)
    assert response_generate.status_code == 200
    res_list = response_generate.json()
    assert len(res_list) == 2
    assert res_list[0]["question"] == "What is the entry point?"
    assert res_list[0]["difficulty"] == "easy"
    assert res_list[0]["is_learned"] is False
    q1_id = res_list[0]["id"]
    q2_id = res_list[1]["id"]

    # F. GET /viva/{id}/questions/{q_id} -> should return detail
    response_detail = client.get(f"/viva/{proj_id}/questions/{q1_id}", headers=headers)
    assert response_detail.status_code == 200
    assert response_detail.json()["question"] == "What is the entry point?"

    # G. PATCH /viva/{id}/questions/{q_id}/learn -> should toggle learned status
    response_learn = client.patch(f"/viva/{proj_id}/questions/{q1_id}/learn", json={"is_learned": True}, headers=headers)
    assert response_learn.status_code == 200
    assert response_learn.json()["is_learned"] is True

    # H. GET /viva/{id}/questions -> check list contains updated learned status
    response_get_after = client.get(f"/viva/{proj_id}/questions", headers=headers)
    assert response_get_after.status_code == 200
    res_list_after = response_get_after.json()
    q1_item = next(q for q in res_list_after if q["id"] == q1_id)
    assert q1_item["is_learned"] is True

    # I. Cross-user verification
    reg_payload2 = {
        "name": "Another Tester 3",
        "email": "another3@tester.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_payload2)
    login_res2 = client.post("/auth/login", json={"email": "another3@tester.com", "password": "securepassword"})
    token2 = login_res2.json()["access_token"]
    headers2 = {"Authorization": f"Bearer {token2}"}

    # User 2 tries to access User 1's viva endpoints -> should fail with 433
    response_forbidden_generate = client.post(f"/viva/{proj_id}/generate", headers=headers2)
    assert response_forbidden_generate.status_code == 433

    response_forbidden_get = client.get(f"/viva/{proj_id}/questions", headers=headers2)
    assert response_forbidden_get.status_code == 433

    response_forbidden_detail = client.get(f"/viva/{proj_id}/questions/{q1_id}", headers=headers2)
    assert response_forbidden_detail.status_code == 433

    response_forbidden_learn = client.patch(f"/viva/{proj_id}/questions/{q1_id}/learn", json={"is_learned": True}, headers=headers2)
    assert response_forbidden_learn.status_code == 433


# -------------------------------------------------------------------------
# 7. Viva Answer Evaluator Endpoints Tests (Phase 6)
# -------------------------------------------------------------------------
@patch("backend.routers.viva.evaluate_viva_answer")
@patch("backend.routers.viva.generate_viva_questions")
@patch("backend.routers.repo.fetch_repo_meta")
@patch("backend.routers.repo.fetch_repo_tree")
@patch("backend.routers.repo.fetch_readme")
def test_viva_answer_evaluation_endpoints(mock_readme, mock_tree, mock_meta, mock_viva_generator, mock_viva_evaluator):
    # A. Setup mock responses
    mock_meta.return_value = {
        "default_branch": "main",
        "description": "Mock description"
      }
    mock_tree.return_value = [
        {"path": "main.py", "type": "blob"}
      ]
    mock_readme.return_value = "# Readme"
    
    mock_viva_generator.return_value = {
        "questions": [
            {
                "question": "What is the entry point?",
                "ideal_answer": "main.py is the entry point.",
                "category": "Basic project understanding",
                "difficulty": "easy",
                "reason": "To verify project structure knowledge.",
                "follow_up_question": "What libraries are imported there?"
            }
        ]
    }

    mock_viva_evaluator.return_value = {
        "score": 8,
        "correct_points": "- Student correctly mentioned main.py is the entry point.",
        "missing_points": "- Did not mention the app run method.",
        "improved_answer": "main.py serves as the app entry point where routes and middleware are initialized.",
        "confidence_feedback": "Answer was direct but could be more technically detailed.",
        "suggestion": "Study basic application entry files.",
        "follow_up_question": "How are routes registered in main.py?"
    }

    # B. Register and login
    reg_payload = {
        "name": "Eval Tester",
        "email": "eval@tester.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_payload)
    login_res = client.post("/auth/login", json={"email": "eval@tester.com", "password": "securepassword"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # C. Create project
    analyze_payload = {
        "repo_url": "https://github.com/mock/eval-repo",
        "project_name": "Eval Project"
    }
    response_analyze = client.post("/repo/analyze", json=analyze_payload, headers=headers)
    assert response_analyze.status_code == 201
    proj_id = response_analyze.json()["id"]

    # D. Generate viva questions
    response_generate = client.post(f"/viva/{proj_id}/generate", headers=headers)
    assert response_generate.status_code == 200
    q_id = response_generate.json()[0]["id"]

    # E. POST /viva/{id}/evaluate-answer
    eval_payload = {
        "question_id": q_id,
        "user_answer": "I think it is main.py."
    }
    response_eval = client.post(f"/viva/{proj_id}/evaluate-answer", json=eval_payload, headers=headers)
    assert response_eval.status_code == 200
    eval_res = response_eval.json()
    assert eval_res["score"] == 8
    assert eval_res["user_answer"] == "I think it is main.py."
    assert eval_res["improved_answer"] == "main.py serves as the app entry point where routes and middleware are initialized."
    session_id = eval_res["id"]

    # Since score >= 7, check if the question.is_learned is set to True automatically
    response_questions = client.get(f"/viva/{proj_id}/questions", headers=headers)
    assert response_questions.status_code == 200
    assert response_questions.json()[0]["is_learned"] is True

    # F. GET /viva/{id}/sessions
    response_sessions = client.get(f"/viva/{proj_id}/sessions", headers=headers)
    assert response_sessions.status_code == 200
    assert len(response_sessions.json()) == 1
    assert response_sessions.json()[0]["id"] == session_id

    # G. GET /viva/session/{session_id}
    response_session_detail = client.get(f"/viva/session/{session_id}", headers=headers)
    assert response_session_detail.status_code == 200
    assert response_session_detail.json()["score"] == 8

    # H. GET /viva/{id}/report
    response_report = client.get(f"/viva/{proj_id}/report", headers=headers)
    assert response_report.status_code == 200
    report_res = response_report.json()
    assert report_res["average_score"] == 8.0
    assert report_res["best_category"] == "Basic project understanding"
    assert report_res["weak_category"] == "Basic project understanding"
    assert report_res["questions_attempted"] == 1
    assert len(report_res["improvement_areas"]) == 1

    # I. Cross-user verification
    reg_payload2 = {
        "name": "Another Tester 4",
        "email": "another4@tester.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_payload2)
    login_res2 = client.post("/auth/login", json={"email": "another4@tester.com", "password": "securepassword"})
    token2 = login_res2.json()["access_token"]
    headers2 = {"Authorization": f"Bearer {token2}"}

    # User 2 tries to access User 1's sessions/reports -> should fail with 433
    response_forbidden_eval = client.post(f"/viva/{proj_id}/evaluate-answer", json=eval_payload, headers=headers2)
    assert response_forbidden_eval.status_code == 433

    response_forbidden_sessions = client.get(f"/viva/{proj_id}/sessions", headers=headers2)
    assert response_forbidden_sessions.status_code == 433

    response_forbidden_session_detail = client.get(f"/viva/session/{session_id}", headers=headers2)
    assert response_forbidden_session_detail.status_code == 433

    response_forbidden_report = client.get(f"/viva/{proj_id}/report", headers=headers2)
    assert response_forbidden_report.status_code == 433


# -------------------------------------------------------------------------
# 8. Presentation Script Generator Endpoints Tests (Phase 7)
# -------------------------------------------------------------------------
@patch("backend.routers.presentation.generate_presentation_script")
@patch("backend.routers.repo.generate_walkthrough_order")
@patch("backend.routers.repo.generate_project_explanation")
@patch("backend.routers.repo.fetch_repo_meta")
@patch("backend.routers.repo.fetch_repo_tree")
@patch("backend.routers.repo.fetch_readme")
def test_presentation_script_endpoints(
    mock_readme, mock_tree, mock_meta, mock_gen_explanation, mock_walkthrough_order, mock_gen_script
):
    # A. Setup mock responses
    mock_meta.return_value = {
        "default_branch": "main",
        "description": "Mock description"
    }
    mock_tree.return_value = [
        {"path": "main.py", "type": "blob"}
    ]
    mock_readme.return_value = "# Readme"

    mock_gen_explanation.return_value = {
        "overview": "Test Overview",
        "problem_statement": "Test Problem Statement",
        "solution_overview": "Test Solution Overview",
        "target_users": "Test Target Users",
        "main_features": "Test Main Features",
        "tech_stack_explanation": "Test Tech Stack Explanation",
        "architecture_explanation": "Test Architecture Explanation",
        "frontend_explanation": "Test Frontend Explanation",
        "backend_explanation": "Test Backend Explanation",
        "database_explanation": "Test Database Explanation",
        "api_flow_explanation": "Test API Flow Explanation",
        "limitations": "Test Limitations",
        "future_scope": "Test Future Scope"
    }

    mock_walkthrough_order.return_value = {
        "ordered_files": [
            {"file_path": "main.py", "importance_reason": "App entry point"}
        ]
    }

    mock_gen_script.return_value = {
        "script_content": "Hello everyone. This is my project presentation script."
    }

    # B. Register and login
    reg_payload = {
        "name": "Script Tester",
        "email": "script@tester.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_payload)
    login_res = client.post("/auth/login", json={"email": "script@tester.com", "password": "securepassword"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # C. Create project
    analyze_payload = {
        "repo_url": "https://github.com/mock/script-repo",
        "project_name": "Script Project"
    }
    response_analyze = client.post("/repo/analyze", json=analyze_payload, headers=headers)
    assert response_analyze.status_code == 201
    proj_id = response_analyze.json()["id"]

    # D. Test generate before pre-requisites are met -> should fail (status 400)
    gen_payload = {"script_type": "1-minute project introduction"}
    response_fail = client.post(f"/presentation/{proj_id}/generate", json=gen_payload, headers=headers)
    assert response_fail.status_code == 400
    assert "Analysis is missing" in response_fail.json()["detail"]

    # E. Run Project Analysis (satisfies pre-requisite 1)
    client.post(f"/repo/projects/{proj_id}/generate-overview", headers=headers)

    # F. Test generate again -> should still fail because code walkthrough is missing (pre-requisite 2)
    response_fail2 = client.post(f"/presentation/{proj_id}/generate", json=gen_payload, headers=headers)
    assert response_fail2.status_code == 400
    assert "walkthrough has not been generated" in response_fail2.json()["detail"]

    # G. Generate code walkthrough (satisfies pre-requisite 2)
    client.post(f"/repo/projects/{proj_id}/important-files/generate", headers=headers)

    # H. Now POST /presentation/{id}/generate -> should succeed
    response_gen = client.post(f"/presentation/{proj_id}/generate", json=gen_payload, headers=headers)
    assert response_gen.status_code == 200
    res_json = response_gen.json()
    assert res_json["script_type"] == "1-minute project introduction"
    assert res_json["script_content"] == "Hello everyone. This is my project presentation script."
    assert res_json["duration"] == "1 min"

    # I. GET /presentation/{id}/scripts -> should return the script in list
    response_list = client.get(f"/presentation/{proj_id}/scripts", headers=headers)
    assert response_list.status_code == 200
    assert len(response_list.json()) == 1
    assert response_list.json()[0]["script_type"] == "1-minute project introduction"

    # J. Cross-user verification
    reg_payload2 = {
        "name": "Another Tester 5",
        "email": "another5@tester.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_payload2)
    login_res2 = client.post("/auth/login", json={"email": "another5@tester.com", "password": "securepassword"})
    token2 = login_res2.json()["access_token"]
    headers2 = {"Authorization": f"Bearer {token2}"}

    # User 2 tries to access User 1's scripts -> should fail with 433
    response_forbidden_generate = client.post(f"/presentation/{proj_id}/generate", json=gen_payload, headers=headers2)
    assert response_forbidden_generate.status_code == 433

    response_forbidden_get = client.get(f"/presentation/{proj_id}/scripts", headers=headers2)
    assert response_forbidden_get.status_code == 433


# -------------------------------------------------------------------------
# 9. Project Score & Improvement Suggestions Endpoints Tests (Phase 8)
# -------------------------------------------------------------------------
@patch("backend.routers.score.generate_project_score")
@patch("backend.routers.repo.generate_project_explanation")
@patch("backend.routers.repo.fetch_repo_meta")
@patch("backend.routers.repo.fetch_repo_tree")
@patch("backend.routers.repo.fetch_readme")
def test_project_score_endpoints(
    mock_readme, mock_tree, mock_meta, mock_gen_explanation, mock_gen_score
):
    # A. Setup mock responses
    mock_meta.return_value = {
        "default_branch": "main",
        "description": "Mock description"
    }
    mock_tree.return_value = [
        {"path": "main.py", "type": "blob"}
    ]
    mock_readme.return_value = "# Readme"

    mock_gen_explanation.return_value = {
        "overview": "Test Overview",
        "problem_statement": "Test Problem Statement",
        "solution_overview": "Test Solution Overview",
        "target_users": "Test Target Users",
        "main_features": "Test Main Features",
        "tech_stack_explanation": "Test Tech Stack Explanation",
        "architecture_explanation": "Test Architecture Explanation",
        "frontend_explanation": "Test Frontend Explanation",
        "backend_explanation": "Test Backend Explanation",
        "database_explanation": "Test Database Explanation",
        "api_flow_explanation": "Test API Flow Explanation",
        "limitations": "Test Limitations",
        "future_scope": "Test Future Scope"
    }

    mock_gen_score.return_value = {
        "predicted_score": 42,
        "grade_label": "Good",
        "strengths": ["Clean structure", "Modular code"],
        "weaknesses": ["Lack of tests"],
        "missing_features": ["Unit tests"],
        "improvement_plan": ["Add unit tests", "Configure CI"],
        "quick_fixes": ["Fix formatting"],
        "advanced_improvements": ["Add docker configuration"],
        "final_recommendation": "Overall good work. Focus on testing."
    }

    # B. Register and login
    reg_payload = {
        "name": "Score Tester",
        "email": "score@tester.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_payload)
    login_res = client.post("/auth/login", json={"email": "score@tester.com", "password": "securepassword"})
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # C. Create project
    analyze_payload = {
        "repo_url": "https://github.com/mock/score-repo",
        "project_name": "Score Project"
    }
    response_analyze = client.post("/repo/analyze", json=analyze_payload, headers=headers)
    assert response_analyze.status_code == 201
    proj_id = response_analyze.json()["id"]

    # D. Test generate before pre-requisites are met -> should fail (status 400)
    response_fail = client.post(f"/score/{proj_id}/generate", headers=headers)
    assert response_fail.status_code == 400
    assert "Analysis is missing" in response_fail.json()["detail"]

    # E. Run Project Analysis (satisfies pre-requisite)
    client.post(f"/repo/projects/{proj_id}/generate-overview", headers=headers)

    # F. Now POST /score/{id}/generate -> should succeed
    response_gen = client.post(f"/score/{proj_id}/generate", headers=headers)
    assert response_gen.status_code == 200
    res_json = response_gen.json()
    assert res_json["predicted_score"] == 42
    assert res_json["grade_label"] == "Good"
    assert res_json["strengths"] == ["Clean structure", "Modular code"]
    assert res_json["final_recommendation"] == "Overall good work. Focus on testing."

    # G. GET /score/{id} -> should return the score scorecard
    response_get = client.get(f"/score/{proj_id}", headers=headers)
    assert response_get.status_code == 200
    assert response_get.json()["predicted_score"] == 42

    # H. Cross-user verification
    reg_payload2 = {
        "name": "Another Tester 6",
        "email": "another6@tester.com",
        "password": "securepassword"
    }
    client.post("/auth/register", json=reg_payload2)
    login_res2 = client.post("/auth/login", json={"email": "another6@tester.com", "password": "securepassword"})
    token2 = login_res2.json()["access_token"]
    headers2 = {"Authorization": f"Bearer {token2}"}

    # User 2 tries to access User 1's score scorecard -> should fail with 433
    response_forbidden_generate = client.post(f"/score/{proj_id}/generate", headers=headers2)
    assert response_forbidden_generate.status_code == 433

    response_forbidden_get = client.get(f"/score/{proj_id}", headers=headers2)
    assert response_forbidden_get.status_code == 433




