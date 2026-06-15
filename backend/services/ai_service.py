import google.generativeai as genai
from pydantic import BaseModel, Field
import json
import re
from typing import List
from ..config import settings
from ..utils.prompt_templates import (
    ANALYSIS_PROMPT_TEMPLATE,
    WALKTHROUGH_ORDER_PROMPT_TEMPLATE,
    FILE_EXPLANATION_PROMPT_TEMPLATE,
    VIVA_GENERATION_PROMPT_TEMPLATE,
    VIVA_EVALUATION_PROMPT_TEMPLATE,
    PRESENTATION_SCRIPT_PROMPT_TEMPLATE,
    PROJECT_SCORE_PROMPT_TEMPLATE
)

# Define the Pydantic schemas for structured outputs
class VivaAnswerEvaluationSchema(BaseModel):
    score: int = Field(..., description="Score out of 10")
    correct_points: str = Field(..., description="Bullet points of what the student got right")
    missing_points: str = Field(..., description="Bullet points of what key concepts were missing or could be expanded")
    improved_answer: str = Field(..., description="A student-friendly draft of how they should have answered the question")
    confidence_feedback: str = Field(..., description="Feedback on the confidence and technical depth of their vocabulary")
    suggestion: str = Field(..., description="Short suggestion of how to study or improve for next time")
    follow_up_question: str = Field(..., description="A logical follow-up question based on their answer")

class PresentationScriptSchema(BaseModel):
    script_content: str = Field(..., description="The complete generated presentation script, formatted with Markdown headers if applicable.")

class ProjectScoreSchema(BaseModel):
    predicted_score: int = Field(..., description="Predicted project grade score out of 50")
    grade_label: str = Field(..., description="Grade rubric category: Poor, Average, Good, or Excellent")
    strengths: List[str] = Field(..., description="List of 3-5 key strengths of the codebase")
    weaknesses: List[str] = Field(..., description="List of 3-5 key weaknesses or examiner concerns")
    missing_features: List[str] = Field(..., description="List of standard features currently missing from the codebase")
    improvement_plan: List[str] = Field(..., description="Step-by-step improvement roadmap steps")
    quick_fixes: List[str] = Field(..., description="Fast code tweaks requiring under 1 hour")
    advanced_improvements: List[str] = Field(..., description="Advanced, structural, or scaling improvements")
    final_recommendation: str = Field(..., description="Detailed constructive defense recommendation and advice")

class FileOrderItem(BaseModel):
    file_path: str = Field(..., description="The exact relative path of the file")
    importance_reason: str = Field(..., description="Brief reason why this file is chosen for the presentation walkthrough")

class WalkthroughOrderSchema(BaseModel):
    ordered_files: List[FileOrderItem] = Field(..., description="Top key files (max 10) to explain, in the recommended order of explanation")

class SingleFileWalkthroughSchema(BaseModel):
    file_purpose: str = Field(..., description="General purpose of the file in the application")
    explanation: str = Field(..., description="Detailed explanation of the structure, main functions, classes, and how it connects with other files")
    presentation_script: str = Field(..., description="What the student should say in the presentation for this file")
    viva_questions: str = Field(..., description="Possible viva questions and answers regarding this file")

class SingleVivaQuestionSchema(BaseModel):
    question: str = Field(..., description="The viva question formulated by the examiner")
    ideal_answer: str = Field(..., description="Concise, high-scoring answer suitable for an engineering student")
    category: str = Field(..., description="One of the selected categories (e.g. Database, Tech stack, Security, etc.)")
    difficulty: str = Field(..., description="easy, medium, or hard")
    reason: str = Field(..., description="Secret examiner rationale behind asking this question")
    follow_up_question: str = Field(..., description="A likely follow-up question the examiner might ask next")

class VivaQuestionsListSchema(BaseModel):
    questions: List[SingleVivaQuestionSchema] = Field(..., description="List of generated viva questions (between 15 and 20)")


class ProjectAnalysisSchema(BaseModel):
    overview: str = Field(..., description="General project overview")
    problem_statement: str = Field(..., description="The problem statement the project addresses")
    solution_overview: str = Field(..., description="How the project solves the problem")
    target_users: str = Field(..., description="The main target users of the application")
    main_features: str = Field(..., description="Key functional features list")
    tech_stack_explanation: str = Field(..., description="Student-friendly explanation of why the tech stack was chosen")
    architecture_explanation: str = Field(..., description="Explanation of folder structures and architecture designs")
    frontend_explanation: str = Field(..., description="Explanation of frontend views and modules")
    backend_explanation: str = Field(..., description="Explanation of backend endpoints and logic flows")
    database_explanation: str = Field(..., description="Explanation of tables, schemas, and queries")
    api_flow_explanation: str = Field(..., description="Description of an API request-response cycle")
    limitations: str = Field(..., description="Current system limitations")
    future_scope: str = Field(..., description="Future scaling capabilities and improvements")

class AIServiceError(Exception):
    pass

# =========================================================================
# Mock Generator Fallbacks (when API key is missing or invalid)
# =========================================================================

def _is_placeholder_key(key: str) -> bool:
    if not key:
        return True
    key_lower = key.lower()
    placeholders = ["your", "placeholder", "change_me", "api_key", "secret"]
    return any(p in key_lower for p in placeholders)

def _mock_project_explanation(repo_name: str, description: str, tech_stack: str) -> dict:
    desc = description or f"A software application named {repo_name} built using {tech_stack}."
    return {
        "overview": f"Overview of {repo_name}: {desc}",
        "problem_statement": f"Managing and building robust engineering workflows in {repo_name} requires a coordinated application stack. Modern solutions often suffer from high configuration overhead and latency bottlenecks.",
        "solution_overview": f"This project solves the problem by providing a streamlined, modular development architecture using {tech_stack}, enabling clean separation of concerns and robust data flow.",
        "target_users": "Software developers, end consumers, and system administrators looking for a modern interface.",
        "main_features": f"- Built-in support for core features of {repo_name}\n- Structured configuration management\n- Seamless integration with {tech_stack} dependencies\n- Optimized request routing and component design",
        "tech_stack_explanation": f"The tech stack incorporates {tech_stack} to leverage their mature ecosystem, high execution speed, and robust community libraries.",
        "architecture_explanation": f"The codebase follows a modular structure where client views communicate with backend services, keeping business logic separate from the presentation layer.",
        "frontend_explanation": f"The frontend uses modern interactive UI elements styled dynamically to manage client states and coordinate data visualization.",
        "backend_explanation": f"The backend implements REST controller endpoints to handle CRUD operations and process incoming request payloads.",
        "database_explanation": f"Data persistence is handled via structured schemas designed to store user details, logs, and core entities efficiently.",
        "api_flow_explanation": f"A client request (e.g. fetching records) is sent to the backend endpoints, which validates input parameters, queries the database layer, and returns JSON formatted responses.",
        "limitations": "No native multi-tenant workspace separation, and relies on basic in-memory caching.",
        "future_scope": "Add OAuth2 single-sign-on (SSO), set up CI/CD pipeline automation, and deploy to cloud environments using Kubernetes."
    }

def _mock_walkthrough_order(file_list_str: str) -> dict:
    ordered_files = []
    lines = file_list_str.split("\n")
    count = 0
    for line in lines:
        line = line.strip()
        if not line or not line.startswith("-"):
            continue
        content_line = line[1:].strip()
        if " (Importance Score:" in content_line:
            file_path = content_line.split(" (Importance Score:")[0].strip()
        else:
            file_path = content_line
        if any(p in file_path.lower() for p in ["node_modules", "venv", ".git", "dist", "package-lock"]):
            continue
        
        reason = "Core application component and configuration manager."
        if "main" in file_path or "app" in file_path:
            reason = "Main entry point initializing services and routing rules."
        elif "model" in file_path:
            reason = "Defines database models and ORM schema mapping."
        elif "route" in file_path or "controller" in file_path:
            reason = "Exposes REST endpoints and delegates request business logic."
        elif "service" in file_path:
            reason = "Coordinates core transactional operations and business flow."
        elif "ui" in file_path or "page" in file_path or "component" in file_path:
            reason = "Renders responsive user interfaces and coordinates state changes."
            
        ordered_files.append({
            "file_path": file_path,
            "importance_reason": reason
        })
        count += 1
        if count >= 6:
            break
            
    if not ordered_files:
        ordered_files = [{"file_path": "App.js", "importance_reason": "Primary client application entry point."}]
        
    return {"ordered_files": ordered_files}

def _mock_file_walkthrough(file_path: str, tech_stack: str) -> dict:
    basename = file_path.split("/")[-1]
    return {
        "file_purpose": f"Handles core logic and utility processing for {basename}.",
        "explanation": f"This file is written in the tech stack configuration of the project. It defines functions and imports libraries necessary to initialize, process, and return data structures corresponding to {basename}.",
        "presentation_script": f"In this module, {basename}, we coordinate the primary processing loop. By separating this logic, we keep the architecture clean and make testing simpler.",
        "viva_questions": f"Q: What is the primary role of {basename}?\nA: It coordinates data mapping and inputs for the matching logic.\n\nQ: How do you handle exceptions in this file?\nA: Standard try-except/try-catch blocks catch parsing errors and return descriptive log messages."
    }

def _generate_smart_mock_walkthrough(
    file_path: str,
    tech_stack: str,
    importance_reason: str = None,
    file_content: str = None
) -> dict:
    basename = file_path.split("/")[-1]
    ext = file_path.split(".")[-1].lower() if "." in file_path else ""
    
    if not file_content:
        return _mock_file_walkthrough(file_path, tech_stack)
        
    # Extract imports
    imports = []
    # Python imports
    for m in re.finditer(r"^(?:import\s+(\w+)|from\s+([\w\.]+)\s+import)", file_content, re.MULTILINE):
        imp = m.group(1) or m.group(2)
        if imp and imp not in imports:
            imports.append(imp)
    # JS/TS imports
    for m in re.finditer(r"^(?:import\s+.*?\s+from\s+['\"](.*?)['\"]|const\s+.*?\s+=\s+require\(['\"](.*?)['\"]\))", file_content, re.MULTILINE):
        imp = m.group(1) or m.group(2)
        if imp:
            imp_name = imp.split("/")[-1]
            if imp_name not in imports:
                imports.append(imp_name)
                
    # Extract Classes
    classes = []
    for m in re.finditer(r"class\s+(\w+)", file_content):
        cls = m.group(1)
        if cls not in classes:
            classes.append(cls)
            
    # Extract Functions / Methods
    functions = []
    # Python defs
    for m in re.finditer(r"def\s+(\w+)\s*\(", file_content):
        fn = m.group(1)
        if fn not in functions and not fn.startswith("_"):
            functions.append(fn)
    # JS functions
    for m in re.finditer(r"(?:function\s+(\w+)|const\s+(\w+)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>)", file_content):
        fn = m.group(1) or m.group(2)
        if fn and fn not in functions and fn not in ["useState", "useEffect", "useContext", "useParams", "useNavigate"]:
            functions.append(fn)
            
    # Extract database columns
    columns = []
    for m in re.finditer(r"(\w+)\s*=\s*Column\(", file_content):
        col = m.group(1)
        if col not in columns:
            columns.append(col)
            
    # Extract API routes
    routes = []
    for m in re.finditer(r"@\w+\.(?:get|post|put|delete|patch)\(['\"](.*?)['\"]", file_content):
        routes.append(m.group(1))
        
    # React hooks detection
    uses_react_hooks = "useState" in file_content or "useEffect" in file_content
    
    # Classify file purpose
    purpose = ""
    category = "Utility module"
    if ext in ["py", "js", "jsx", "tsx", "ts"]:
        if "model" in file_path.lower() or columns:
            purpose = f"Defines the database schema and model structure for `{basename}`."
            category = "Database Model"
        elif "route" in file_path.lower() or "controller" in file_path.lower() or routes:
            purpose = f"Exposes API endpoints (routes: {', '.join(routes[:3])}) and delegates incoming client requests."
            category = "API Routing/Controller"
        elif "service" in file_path.lower() or "utils" in file_path.lower():
            purpose = f"Implements backend helper methods and core business logic services."
            category = "Service/Utility"
        elif "page" in file_path.lower() or "view" in file_path.lower() or "component" in file_path.lower() or uses_react_hooks:
            purpose = f"Renders the React/UI interface component for `{basename}` and handles client-side state management."
            category = "Frontend UI Component"
        elif "main" in file_path.lower() or "app" in file_path.lower():
            purpose = f"Acts as the main application entry point, initializing services, routers, and application startup configs."
            category = "Entry Point"
            
    if not purpose:
        purpose = f"Handles logical operations and processes definitions for `{basename}`."
        
    imports_str = ", ".join(imports[:5]) if imports else "standard libraries"
    funcs_str = ", ".join(functions[:6]) if functions else "main script logic"
    classes_str = ", ".join(classes) if classes else ""
    
    explanation_parts = [
        f"This file acts as a `{category}` within the project architecture. It handles the following responsibilities:\n- {purpose}\n"
    ]
    if importance_reason:
        explanation_parts.append(f"- Why it's critical: {importance_reason}\n")
        
    explanation_parts.append(f"Technical Breakdown:")
    explanation_parts.append(f"- **Dependencies/Imports**: Imports modules like `{imports_str}`.")
    if classes_str:
        explanation_parts.append(f"- **Classes**: Defines class structures: `{classes_str}`.")
    if functions:
        explanation_parts.append(f"- **Functions & Methods**: Defines handlers/methods: `{funcs_str}`.")
    if columns:
        explanation_parts.append(f"- **Database Fields**: Persists attributes: `{', '.join(columns[:6])}`.")
    if routes:
        explanation_parts.append(f"- **API Routes Exposed**: {', '.join(routes[:4])}")
        
    explanation = "\n".join(explanation_parts)
    
    # Presentation script
    script_parts = [
        f"In this slide, I'd like to talk about `{basename}`. This file is responsible for: {purpose.lower()}"
    ]
    if functions:
        script_parts.append(f"Inside the file, I implemented critical routines like `{funcs_str}`.")
    if columns:
        script_parts.append(f"It manages persistent attributes such as `{', '.join(columns[:4])}` to interact with the database.")
    script_parts.append("By setting up this component, we ensure that our data flows securely and is parsed correctly before sending responses back to the client.")
    
    presentation_script = " ".join(script_parts)
    
    # Viva questions
    viva_q_list = []
    if category == "Database Model":
        viva_q_list.append(
            f"Q: What database entity does {basename} define, and what are its primary keys?\n"
            f"A: It defines the schema attributes. Primary columns are standard auto-incrementing integer IDs and relational foreign keys."
        )
        viva_q_list.append(
            f"Q: Why use SQLAlchemy ORM models instead of raw SQL queries here?\n"
            f"A: ORM models make the codebase database-agnostic, improve security by preventing SQL injection, and allow writing clean object-oriented code."
        )
    elif category == "API Routing/Controller":
        viva_q_list.append(
            f"Q: What HTTP verbs are handled in {basename}?\n"
            f"A: It maps request paths using routes: {', '.join(routes[:3]) or 'GET/POST'} endpoints to perform CRUD actions."
        )
        viva_q_list.append(
            f"Q: How are validation and errors handled for incoming requests in this file?\n"
            f"A: It relies on dependency validation models and standard HTTPExceptions to catch invalid parameters and return error payloads."
        )
    elif category == "Frontend UI Component":
        viva_q_list.append(
            f"Q: How is component state managed in {basename}?\n"
            f"A: State is coordinated locally using hooks like useState and synchronizes data updates from the API using async fetch services."
        )
        viva_q_list.append(
            f"Q: How do you handle responsive scaling and styling for this component?\n"
            f"A: We use Tailwind utility classes (e.g. flex, grid, md:layout) to make it responsive across screen dimensions."
        )
    else:
        viva_q_list.append(
            f"Q: What is the main role of {basename} in the architecture?\n"
            f"A: It serves as a `{category}` to handle logical utilities, parsing imports like `{imports_str}` to support core system processing."
        )
        viva_q_list.append(
            f"Q: How would you scale the logic of {basename} for high-concurrency environments?\n"
            f"A: We could extract compute-heavy blocks into async background task workers and cache intermediate configurations."
        )
        
    viva_questions = "\n\n".join(viva_q_list)
    
    return {
        "file_purpose": purpose,
        "explanation": explanation,
        "presentation_script": presentation_script,
        "viva_questions": viva_questions
    }

def _mock_viva_questions(repo_name: str, tech_stack: str) -> dict:
    techs = [t.strip() for t in tech_stack.split(",") if t.strip()]
    main_tech = techs[0] if techs else "Modern UI/API stack"
    
    questions = [
        {
            "question": f"Why did you choose {main_tech} for this project?",
            "ideal_answer": f"We chose {main_tech} because it offers high performance, an active ecosystem of libraries, and fits well with the modular architecture of the application.",
            "category": "Tech Stack",
            "difficulty": "easy",
            "reason": "To test the student's reasoning behind framework selection.",
            "follow_up_question": "What alternatives did you consider?"
        },
        {
            "question": f"How is client-server security handled in {repo_name}?",
            "ideal_answer": "We enforce secure cross-origin resource sharing (CORS) rules on the server side and validate session parameters to prevent unauthorized request forgery.",
            "category": "Security",
            "difficulty": "medium",
            "reason": "To verify authorization and token validation principles.",
            "follow_up_question": "How do you store sensitive passwords?"
        },
        {
            "question": f"Describe the database schema design and relations in the system.",
            "ideal_answer": "The database uses relational tables where records are linked via foreign keys (e.g. projects belong to users). Indexing is applied to primary query keys to ensure fast retrievals.",
            "category": "Database",
            "difficulty": "medium",
            "reason": "To test database design and query normalization understanding.",
            "follow_up_question": "How do you handle schema migrations?"
        },
        {
            "question": "How did you verify the correctness of the code during development?",
            "ideal_answer": "We implemented modular unit tests for core logical controllers, ran code linting tools to maintain styling guidelines, and performed manual integration checks.",
            "category": "Testing",
            "difficulty": "easy",
            "reason": "To assess software quality assurance knowledge.",
            "follow_up_question": "What testing frameworks did you use?"
        },
        {
            "question": "What are the scaling limitations of this system, and how would you resolve them?",
            "ideal_answer": "Currently, high concurrency could bottleneck database connection pools. We can resolve this by adding a Redis caching layer for read-heavy operations and load-balancing traffic across multiple instances.",
            "category": "Limitations",
            "difficulty": "hard",
            "reason": "Checks advanced awareness of performance bottlenecks.",
            "follow_up_question": "How would you implement containerization for scaling?"
        },
        {
            "question": "How is authentication and session persistence handled for users?",
            "ideal_answer": "We implement token-based session validation. Upon login, the server issues a secure token which the client stores locally and attaches to the Authorization header of subsequent API requests.",
            "category": "Authentication",
            "difficulty": "medium",
            "reason": "To verify user session management and state persistence mechanisms.",
            "follow_up_question": "How do you handle token expiration and token invalidation on logout?"
        },
        {
            "question": "What is the purpose of environment variables (.env files) in your project configuration?",
            "ideal_answer": "Environment variables decouple sensitive credentials (such as database URLs and private tokens) from code repository logic. This allows flexible deployments across local, staging, and production servers without rewriting code.",
            "category": "Basic project understanding",
            "difficulty": "easy",
            "reason": "To test basic deployment hygiene and security configurations.",
            "follow_up_question": "Should you commit the .env file to public version control like GitHub?"
        },
        {
            "question": "Describe a typical API request-response cycle in this application.",
            "ideal_answer": "An API request is sent from the frontend client, caught by the backend routing handlers, validated using schemas, processed by service modules, and finally serialized to return a JSON payload to the client.",
            "category": "API flow",
            "difficulty": "medium",
            "reason": "To check flow integration and routing request cycles.",
            "follow_up_question": "How do you handle validation failures in this cycle?"
        },
        {
            "question": "How does database indexing improve query speeds, and what are its performance trade-offs?",
            "ideal_answer": "Indexing speeds up query lookups from O(N) linear scans to O(log N) tree searches. However, indexing increases storage overhead and slows down write/update transactions since index tables must be updated.",
            "category": "Database",
            "difficulty": "hard",
            "reason": "To test advanced performance tuning and database index internals.",
            "follow_up_question": "How do you decide which database columns to index?"
        },
        {
            "question": "What is the purpose of CORS (Cross-Origin Resource Sharing) and how did you configure it?",
            "ideal_answer": "CORS is a browser security protocol that prevents malicious scripts on one origin from making API queries to another origin. We configured CORS middleware on our server to allow requests from authorized client hosts.",
            "category": "Security",
            "difficulty": "medium",
            "reason": "To ensure integration awareness and network security principles.",
            "follow_up_question": "What is a CORS preflight request?"
        }
    ]
    return {"questions": questions}

def _mock_viva_evaluation(user_answer: str) -> dict:
    score = 5
    if len(user_answer) > 50:
        score = 8
    elif len(user_answer) > 20:
        score = 6
        
    return {
        "score": score,
        "correct_points": "- Mentioned core components and terms of the question.",
        "missing_points": "- Could expand on detailed architecture implications.\n- Missing specific technical keywords.",
        "improved_answer": "An improved response would be: The system processes this via a decoupled workflow, validating headers, and handling database exceptions cleanly.",
        "confidence_feedback": "Simulated vocabulary review: vocabulary is clear but could be more formal.",
        "suggestion": "Read standard college definitions for this technical topic.",
        "follow_up_question": "Can you elaborate on how databases scale under this model?"
    }

def _mock_presentation_script(
    project_name: str,
    tech_stack: str,
    script_type: str,
    analysis_context: str = None,
    code_explanations_context: str = None
) -> dict:
    if not analysis_context:
        analysis_context = ""
    if not code_explanations_context:
        code_explanations_context = ""
        
    def extract_section(name: str, default_text: str) -> str:
        for line in analysis_context.splitlines():
            if line.startswith(f"{name}:"):
                return line.split(f"{name}:", 1)[1].strip()
        return default_text

    overview = extract_section("Overview", f"A software application named {project_name} built using {tech_stack}.")
    problem = extract_section("Problem Statement", "Modern workflows suffer from configuration latency and lack centralized interfaces.")
    solution = extract_section("Solution Overview", "Our system provides modular services and clean API routing to minimize overhead.")
    tech_stack_explanation = extract_section("Tech Stack Explanation", f"We chose {tech_stack} due to their lightweight design and mature community packages.")
    architecture = extract_section("Architecture", "A decoupled structure separating client-side logic from server services.")
    database_explanation = extract_section("Database", "Structured tables designed with index parameters for query optimization.")
    api_flow = extract_section("API Flows", "Validating requests against validation schemas, delegating logical processing, and returning response payloads.")
    limitations = extract_section("Limitations", "Currently limited by connection thresholds and localized caching.")
    future_scope = extract_section("Future Scope", "Moving to fully distributed cloud setups and introducing auth protocols.")

    files = []
    current_file = None
    for line in code_explanations_context.splitlines():
        line = line.strip()
        if line.startswith("File:"):
            current_file = {"path": line.split("File:", 1)[1].strip(), "purpose": ""}
            files.append(current_file)
        elif line.startswith("Purpose:") and current_file:
            current_file["purpose"] = line.split("Purpose:", 1)[1].strip()

    files_list_str = ""
    if files:
        files_list_str = "\n".join([f"- **{f['path']}**: {f['purpose'] or 'Coordinates application logical modules.'}" for f in files[:4]])
    else:
        files_list_str = "- **App.js**: Client interface manager.\n- **server.js**: Backend initialization script."

    content = ""

    if script_type == "1-minute project introduction":
        content = (
            f"### 1-Minute Project Introduction Script — {project_name}\n\n"
            f"**Speaker Script:**\n"
            f"\"Good morning, respected external evaluation panel. Today, we are presenting our project: **{project_name}**.\n\n"
            f"The primary goal of this application is to solve a key industry bottleneck: {problem.lower()}\n\n"
            f"To address this, our system provides an elegant, end-to-end solution: {solution.lower()} "
            f"The entire project is implemented using a modern technical stack consisting of **{tech_stack}**.\n\n"
            f"During our defense today, we will demonstrate the core system capabilities, explain our database design, and walk through our API request workflows. Thank you for your time, and we are ready to move into the architecture details.\""
        )

    elif script_type == "3-minute project explanation":
        content = (
            f"### 3-Minute Project Explanation Script — {project_name}\n\n"
            f"**Speaker Script:**\n"
            f"\"Respected evaluation panel, today I am going to explain the architecture and capabilities of our project, **{project_name}**.\n\n"
            f"Let's begin with the problem statement. In the software domain, {problem.lower()}\n\n"
            f"Our project addresses this problem. **{project_name}** implements a robust platform where: {solution.lower()}\n\n"
            f"We selected **{tech_stack}** as our primary technology stack. {tech_stack_explanation}\n\n"
            f"Looking at our folder architecture: {architecture.lower()} This guarantees separation of concerns and clear logical boundaries.\n\n"
            f"On the backend, request mapping operates cleanly. For instance: {api_flow.lower()} All database records are normalized and mapped efficiently.\n\n"
            f"To summarize, this project is modular, highly performant, and scales well. Thank you, we are now ready to demonstrate the live application workflows.\""
        )

    elif script_type == "5-minute full presentation":
        content = (
            f"### 5-Minute Full Presentation Script — {project_name}\n\n"
            f"**Speaker Script:**\n"
            f"\"Respected examiners and committee members, welcome to our project defense for **{project_name}**.\n\n"
            f"Our project addresses a key real-world challenge: {problem.lower()}\n\n"
            f"To tackle this, we built a modular software application. {overview}\n\n"
            f"Why did we select this tech stack? We used **{tech_stack}** because it offers high processing performance, secure execution environments, and rapid development iteration cycles. {tech_stack_explanation}\n\n"
            f"Let's discuss the software design. The project implements a decoupled service model: {architecture.lower()} Client views interact with API endpoints, which perform transaction queries against the database.\n\n"
            f"Speaking of data storage, our database is designed for scale: {database_explanation.lower()}\n\n"
            f"A typical application request cycle follows a structured flow. {api_flow.lower()}\n\n"
            f"While the system is robust, there are certain limitations: {limitations.lower()} To resolve these, our future roadmap includes: {future_scope.lower()}\n\n"
            f"In conclusion, **{project_name}** successfully meets all initial functional requirements. Thank you, and we are ready to answer your questions.\""
        )

    elif script_type == "10-minute detailed presentation":
        content = (
            f"### 10-Minute Comprehensive Presentation Script — {project_name}\n\n"
            f"**Speaker Script:**\n"
            f"\"Respected external examiners, welcome to our comprehensive project defense for **{project_name}**.\n\n"
            f"**1. Project Context & Motivation:**\n"
            f"Our primary motivation stems from standard industry challenges. In particular: {problem}\n\n"
            f"**2. Solution & Core Stack:**\n"
            f"We designed and implemented **{project_name}** to serve as a high-performance system. {overview} "
            f"Our stack leverages **{tech_stack}**. {tech_stack_explanation}\n\n"
            f"**3. System Architecture & Boundaries:**\n"
            f"The project structure separates logic clean and follows decoupling patterns: {architecture} "
            f"All business logic is isolated from UI render loops, which makes unit testing easier.\n\n"
            f"**4. Code Walkthrough & Key Files:**\n"
            f"We indexed the repository's files to establish clear presenters: \n{files_list_str}\n\n"
            f"**5. Database & API request pipeline:**\n"
            f"Data storage design centers on integrity: {database_explanation} "
            f"Every API call is processed through middleware: {api_flow}\n\n"
            f"**6. Limitations & Future Roadmap:**\n"
            f"Current bottlenecks are: {limitations} We plan to introduce: {future_scope} in the next build version.\n\n"
            f"Thank you for your attention. We will now proceed with a live demo of the application controllers and open the floor to viva questions.\""
        )

    elif script_type == "Slide-wise explanation":
        content = (
            f"### Slide-Wise Speech Guide & Slides outline — {project_name}\n\n"
            f"#### **Slide 1: Project Title & Introduction**\n"
            f"- **Visuals/Bullets**:\n"
            f"  * Project Name: {project_name}\n"
            f"  * Tech Stack: {tech_stack}\n"
            f"  * Prepared for final year project defense evaluation\n"
            f"- **Speaker Script**:\n"
            f"  * \"Good morning, respected external evaluation panel. Today, we are presenting our project: **{project_name}**. Our project is built using a modern stack consisting of {tech_stack}. Let's look at the problem statement in the next slide.\"\n\n"
            f"#### **Slide 2: Problem Statement**\n"
            f"- **Visuals/Bullets**:\n"
            f"  * Core industry bottleneck\n"
            f"  * Issues: {problem[:100]}...\n"
            f"  * Inefficiencies in conventional paradigms\n"
            f"- **Speaker Script**:\n"
            f"  * \"Here on Slide 2, we present the motivation. In standard systems, developers face major overheads: {problem.lower()} This is why our project is necessary.\"\n\n"
            f"#### **Slide 3: Solution & Core Stack**\n"
            f"- **Visuals/Bullets**:\n"
            f"  * Proposed modular application solution\n"
            f"  * Benefits: {solution[:100]}...\n"
            f"  * Framework choices: {tech_stack}\n"
            f"- **Speaker Script**:\n"
            f"  * \"Slide 3 highlights the solution. We built an integrated system: {solution.lower()} We selected {tech_stack} because it handles requests fast and provides lightweight runtime containers.\"\n\n"
            f"#### **Slide 4: Architecture & Important Code Files**\n"
            f"- **Visuals/Bullets**:\n"
            f"  * MVC / Decoupled system layers\n"
            f"  * Folder blueprint mapping\n"
            f"  * Primary modules: {', '.join([f['path'].split('/')[-1] for f in files[:3]]) or 'Core config/views'}\n"
            f"- **Speaker Script**:\n"
            f"  * \"Moving on to Slide 4, this is our technical folder architecture. It splits concerns clean: {architecture.lower()} We will walk through the code structure for our routing and database services next.\"\n\n"
            f"#### **Slide 5: Limitations, Future Work & Conclusion**\n"
            f"- **Visuals/Bullets**:\n"
            f"  * Scaling boundaries: {limitations[:80]}...\n"
            f"  * Future scope: {future_scope[:80]}...\n"
            f"  * Summary of project outcomes\n"
            f"- **Speaker Script**:\n"
            f"  * \"Finally, on Slide 5, we cover constraints and future paths. Current boundaries: {limitations.lower()} We plan to scale by: {future_scope.lower()} Thank you for your time, we are now ready to start the live application demo.\""
        )

    elif script_type == "Code walkthrough script":
        files_walkthrough_items = []
        if files:
            for idx, f in enumerate(files[:7]):  # Explain up to 7 files in detail!
                file_path = f['path']
                basename = file_path.split("/")[-1]
                ext = file_path.split(".")[-1].lower() if "." in file_path else ""
                purpose = f['purpose']
                
                # Standardize purpose
                clean_purpose = ""
                if purpose and purpose.lower() not in ["n/a", "none", "null", ""]:
                    clean_purpose = purpose.strip()
                    if not clean_purpose.endswith("."):
                        clean_purpose += "."
                
                # Determine custom details based on filename and type
                if "db" in basename.lower() or "model" in basename.lower() or "schema" in basename.lower():
                    role_desc = "defines our database schema and structures relationships between tables"
                    details = "This establishes key data types and relational mappings, ensuring data integrity and normalization."
                elif "route" in basename.lower() or "controller" in basename.lower() or "api" in basename.lower() or "endpoint" in basename.lower():
                    role_desc = "exposes secure API endpoints and coordinates request-response mapping"
                    details = "It validates incoming payloads, processes CORS headers, and routes them to our backend service handlers."
                elif "auth" in basename.lower() or "jwt" in basename.lower() or "security" in basename.lower():
                    role_desc = "handles user authentication, password hashing, and secure session management"
                    details = "By enforcing token validation and access checks here, we keep our endpoints secure from unauthorized requests."
                elif "config" in basename.lower() or ".env" in basename.lower() or "settings" in basename.lower():
                    role_desc = "manages application environment variables and system settings"
                    details = "This reads configurations like database URLs or API tokens, ensuring we don't hardcode sensitive parameters."
                elif ext in ["tsx", "jsx"] or "page" in basename.lower() or "component" in basename.lower() or "view" in basename.lower():
                    role_desc = "renders the interactive user interface and coordinates local page states"
                    details = "It captures user events, handles responsive grid layouts, and makes async API calls to update the state dynamically."
                elif "service" in basename.lower() or "helper" in basename.lower() or "utils" in basename.lower() or "tool" in basename.lower() or "scraper" in basename.lower():
                    role_desc = "encapsulates business logic rules and background processing helper methods"
                    details = "By separating these transactions from the routers, we keep our codebase decoupled and easy to unit test."
                else:
                    role_desc = "coordinates core logical processing rules for this module"
                    details = "It imports key dependencies and provides structure for processing data requests cleanly."

                if clean_purpose:
                    speech_text = f"Here in `{basename}`, the primary role is to: {clean_purpose.lower()} {details}"
                else:
                    speech_text = f"Here in `{basename}`, this module {role_desc}. {details}"

                files_walkthrough_items.append(
                    f"**File {idx + 1}: {file_path}**\n"
                    f"  * *What to Say*: \"{speech_text}\""
                )
        else:
            files_walkthrough_items.append(
                f"**File 1: Backend Entry**\n"
                f"  * *What to Say*: \"Here in backend entry, we initialize our express/fastapi routing and map middle components. This coordinates connection boundaries.\""
            )
            files_walkthrough_items.append(
                f"**File 2: Frontend Main UI**\n"
                f"  * *What to Say*: \"In this view module, we render visual containers and invoke axios/fetch handlers to synchronize list tables.\""
            )
        files_walkthrough_str = "\n\n".join(files_walkthrough_items)

        content = (
            f"### Technical Code Walkthrough Script — {project_name}\n\n"
            f"**Speaker Script:**\n"
            f"\"Respected evaluation panel, let's proceed with the repository code walkthrough. I will explain the most critical files in our codebase in order.\n\n"
            f"{files_walkthrough_str}\n\n"
            f"By structuring our codebase this way, we ensure clean dependency injection and modularity. I will now open these files in the IDE to show execution logs.\""
        )

    elif script_type == "Conclusion and future scope script":
        content = (
            f"### Project Conclusion & Future Scope Script — {project_name}\n\n"
            f"**Speaker Script:**\n"
            f"\"Respected examiners, as we conclude our project defense for **{project_name}**, I'd like to summarize the final results.\n\n"
            f"In summary, we built a fully functional platform that achieves all motivating goals: {overview.lower()}\n\n"
            f"However, there are certain logical boundaries and constraints in the current release: {limitations.lower()}\n\n"
            f"For future scaling, we plan to implement a clear roadmap: {future_scope.lower()}\n\n"
            f"Thank you for this learning opportunity. We are happy to answer any questions about the code logic or system testing. Thank you.\""
        )

    else:
        content = (
            f"### Presentation Script: {script_type} — {project_name}\n\n"
            f"**Speaker Script:**\n"
            f"\"Good morning, respected evaluation panel. Today, we are presenting our project: **{project_name}**.\n\n"
            f"This presentation covers the motivating problem statement: {problem.lower()}\n"
            f"And our proposed solution: {solution.lower()} using a tech stack of {tech_stack}.\n\n"
            f"Thank you, and we are now open to questions.\""
        )

    return {"script_content": content}

def _mock_project_score(project_name: str, tech_stack: str) -> dict:
    # Deterministic but different score for each project based on name hashing
    name_hash = sum(ord(c) for c in project_name)
    # Map to score between 28 and 48 out of 50
    score = 28 + (name_hash % 21)
    
    if score >= 45:
        grade = "Excellent"
    elif score >= 35:
        grade = "Good"
    elif score >= 25:
        grade = "Average"
    else:
        grade = "Poor"

    return {
        "predicted_score": score,
        "grade_label": grade,
        "strengths": [
            "Good separation of codebase layers.",
            f"Sensible integration of {tech_stack}.",
            "Indexed database structures."
        ],
        "weaknesses": [
            "Lacks complete unit test coverage.",
            "Missing environment variable configuration instructions."
        ],
        "missing_features": [
            "Docker setup for local containerization.",
            "GitHub Actions CI/CD validation rules."
        ],
        "improvement_plan": [
            "Add pytest test suites for endpoint verification.",
            "Write a Dockerfile and deploy to staging."
        ],
        "quick_fixes": [
            "Document environment configurations in a .env.example file.",
            "Remove unused imports in backend routers."
        ],
        "advanced_improvements": [
            "Add Prometheus/Grafana server metric log monitors.",
            "Implement secure OAuth2 authentication flow."
        ],
        "final_recommendation": f"Great codebase overall. Focus your defense on the modular design patterns and the integration of {tech_stack}."
    }

# =========================================================================
# Main AI Generator Endpoints with Resilient Fallbacks
# =========================================================================

def generate_project_explanation(
    repo_name: str,
    description: str,
    tech_stack: str,
    important_files_str: str,
    file_tree_str: str,
    readme_content: str
) -> dict:
    if _is_placeholder_key(settings.GEMINI_API_KEY):
        print("GEMINI_API_KEY is placeholder or missing. Falling back to mock generator.")
        return _mock_project_explanation(repo_name, description, tech_stack)

    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        
        prompt = ANALYSIS_PROMPT_TEMPLATE.format(
            repo_name=repo_name,
            description=description or "No description provided.",
            tech_stack=tech_stack,
            important_files=important_files_str,
            file_tree=file_tree_str,
            readme_content=readme_content[:5000]
        )
        
        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(
                response_mime_type="application/json",
                response_schema=ProjectAnalysisSchema,
            ),
        )
        
        return json.loads(response.text)
    except Exception as e:
        print(f"Gemini API error in generate_project_explanation ({e}). Falling back to mock generator.")
        return _mock_project_explanation(repo_name, description, tech_stack)

def generate_walkthrough_order(
    repo_name: str,
    description: str,
    tech_stack: str,
    file_list_str: str
) -> dict:
    if _is_placeholder_key(settings.GEMINI_API_KEY):
        print("GEMINI_API_KEY is placeholder or missing. Falling back to mock generator.")
        return _mock_walkthrough_order(file_list_str)

    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        
        prompt = WALKTHROUGH_ORDER_PROMPT_TEMPLATE.format(
            repo_name=repo_name,
            description=description or "No description provided.",
            tech_stack=tech_stack,
            file_list_str=file_list_str
        )
        
        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(
                response_mime_type="application/json",
                response_schema=WalkthroughOrderSchema,
            ),
        )
        
        return json.loads(response.text)
    except Exception as e:
        print(f"Gemini API error in generate_walkthrough_order ({e}). Falling back to mock generator.")
        return _mock_walkthrough_order(file_list_str)

def generate_file_walkthrough(
    repo_name: str,
    tech_stack: str,
    file_path: str,
    importance_reason: str,
    file_content: str,
    file_tree_context: str
) -> dict:
    if _is_placeholder_key(settings.GEMINI_API_KEY):
        print("GEMINI_API_KEY is placeholder or missing. Falling back to mock generator.")
        return _generate_smart_mock_walkthrough(file_path, tech_stack, importance_reason, file_content)

    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        
        content_placeholder = file_content[:10000] if file_content else "Unavailable"
        
        prompt = FILE_EXPLANATION_PROMPT_TEMPLATE.format(
            repo_name=repo_name,
            tech_stack=tech_stack,
            file_path=file_path,
            importance_reason=importance_reason,
            file_content_placeholder=content_placeholder,
            file_tree_context=file_tree_context
        )
        
        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(
                response_mime_type="application/json",
                response_schema=SingleFileWalkthroughSchema,
            ),
        )
        
        return json.loads(response.text)
    except Exception as e:
        print(f"Gemini API error in generate_file_walkthrough ({e}). Falling back to mock generator.")
        return _generate_smart_mock_walkthrough(file_path, tech_stack, importance_reason, file_content)

def generate_viva_questions(
    repo_name: str,
    tech_stack: str,
    readme_content: str,
    file_tree: str,
    overview_analysis_str: str,
    file_explanations_str: str
) -> dict:
    if _is_placeholder_key(settings.GEMINI_API_KEY):
        print("GEMINI_API_KEY is placeholder or missing. Falling back to mock generator.")
        return _mock_viva_questions(repo_name, tech_stack)

    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        
        prompt = VIVA_GENERATION_PROMPT_TEMPLATE.format(
            repo_name=repo_name,
            tech_stack=tech_stack,
            readme_content=readme_content[:5000] if readme_content else "No README content.",
            file_tree=file_tree,
            overview_analysis_str=overview_analysis_str,
            file_explanations_str=file_explanations_str
        )
        
        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(
                response_mime_type="application/json",
                response_schema=VivaQuestionsListSchema,
            ),
        )
        
        return json.loads(response.text)
    except Exception as e:
        print(f"Gemini API error in generate_viva_questions ({e}). Falling back to mock generator.")
        return _mock_viva_questions(repo_name, tech_stack)

def evaluate_viva_answer(
    project_name: str,
    tech_stack: str,
    question: str,
    ideal_answer: str,
    user_answer: str
) -> dict:
    if _is_placeholder_key(settings.GEMINI_API_KEY):
        print("GEMINI_API_KEY is placeholder or missing. Falling back to mock generator.")
        return _mock_viva_evaluation(user_answer)

    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        
        prompt = VIVA_EVALUATION_PROMPT_TEMPLATE.format(
            project_name=project_name,
            tech_stack=tech_stack,
            question=question,
            ideal_answer=ideal_answer,
            user_answer=user_answer
        )
        
        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(
                response_mime_type="application/json",
                response_schema=VivaAnswerEvaluationSchema,
            ),
        )
        
        return json.loads(response.text)
    except Exception as e:
        print(f"Gemini API error in evaluate_viva_answer ({e}). Falling back to mock generator.")
        return _mock_viva_evaluation(user_answer)

def generate_presentation_script(
    project_name: str,
    tech_stack: str,
    analysis_context: str,
    code_explanations_context: str,
    script_type: str
) -> dict:
    if _is_placeholder_key(settings.GEMINI_API_KEY):
        print("GEMINI_API_KEY is placeholder or missing. Falling back to mock generator.")
        return _mock_presentation_script(
            project_name=project_name,
            tech_stack=tech_stack,
            script_type=script_type,
            analysis_context=analysis_context,
            code_explanations_context=code_explanations_context
        )

    durations = {
        "1-minute project introduction": "1-minute speech script (~130 to 150 words)",
        "3-minute project explanation": "3-minute overview script (~390 to 450 words)",
        "5-minute full presentation": "5-minute comprehensive presentation script (~650 to 750 words)",
        "10-minute detailed presentation": "10-minute highly detailed presentation script (~1300 to 1500 words)",
        "Slide-wise explanation": "Slide-wise speech guide with bullet points and script for each slide (~5 slides)",
        "Code walkthrough script": "Script focusing on explaining code folder setup and critical code flows",
        "Conclusion and future scope script": "Wrap-up script focusing on results, limitations, future work, and conclusion"
    }
    duration_format = durations.get(script_type, "Custom presentation script")

    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        
        prompt = PRESENTATION_SCRIPT_PROMPT_TEMPLATE.format(
            project_name=project_name,
            tech_stack=tech_stack,
            analysis_context=analysis_context,
            code_explanations_context=code_explanations_context,
            script_type=script_type,
            duration_format=duration_format
        )
        
        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(
                response_mime_type="application/json",
                response_schema=PresentationScriptSchema,
            ),
        )
        
        return json.loads(response.text)
    except Exception as e:
        print(f"Gemini API error in generate_presentation_script ({e}). Falling back to mock generator.")
        return _mock_presentation_script(
            project_name=project_name,
            tech_stack=tech_stack,
            script_type=script_type,
            analysis_context=analysis_context,
            code_explanations_context=code_explanations_context
        )

def generate_project_score(
    project_name: str,
    tech_stack: str,
    analysis_context: str,
    code_explanations_context: str
) -> dict:
    if _is_placeholder_key(settings.GEMINI_API_KEY):
        print("GEMINI_API_KEY is placeholder or missing. Falling back to mock generator.")
        return _mock_project_score(project_name, tech_stack)

    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        
        prompt = PROJECT_SCORE_PROMPT_TEMPLATE.format(
            project_name=project_name,
            tech_stack=tech_stack,
            analysis_context=analysis_context,
            code_explanations_context=code_explanations_context
        )
        
        response = model.generate_content(
            prompt,
            generation_config=genai.types.GenerationConfig(
                response_mime_type="application/json",
                response_schema=ProjectScoreSchema,
            ),
        )
        
        return json.loads(response.text)
    except Exception as e:
        print(f"Gemini API error in generate_project_score ({e}). Falling back to mock generator.")
        return _mock_project_score(project_name, tech_stack)
