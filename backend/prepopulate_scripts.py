import sys
import os
import sqlite3

# Adjust path to import backend
sys.path.append(r"C:\Users\Admin\OneDrive\Desktop\unix.project")

from backend.services.ai_service import _mock_presentation_script

# Valid script types and durations mapping from presentation router
SCRIPT_TYPES = {
    "1-minute project introduction": "1 min",
    "3-minute project explanation": "3 mins",
    "5-minute full presentation": "5 mins",
    "10-minute detailed presentation": "10 mins",
    "Slide-wise explanation": "Slide-wise",
    "Code walkthrough script": "Walkthrough",
    "Conclusion and future scope script": "Conclusion"
}

db_path = r"C:\Users\Admin\OneDrive\Desktop\unix.project\project_defense.db"
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Get all projects
cursor.execute("SELECT id, project_name, tech_stack FROM projects")
projects = cursor.fetchall()

for project in projects:
    project_id, project_name, tech_stack = project
    
    # Check if analysis exists
    cursor.execute("SELECT COUNT(*) FROM project_analysis WHERE project_id = ?", (project_id,))
    has_analysis = cursor.fetchone()[0] > 0
    
    # Check if explanations exist
    cursor.execute("SELECT COUNT(*) FROM code_explanations WHERE project_id = ?", (project_id,))
    has_explanations = cursor.fetchone()[0] > 0
    
    if not (has_analysis and has_explanations):
        print(f"Skipping project: {project_name} (ID: {project_id}) - missing analysis or walkthrough order.")
        continue
        
    print(f"Processing project: {project_name} (ID: {project_id})")

    # Get analysis
    cursor.execute("SELECT overview, problem_statement, solution_overview, tech_stack_explanation, architecture_explanation, frontend_explanation, backend_explanation, database_explanation, api_flow_explanation, limitations, future_scope FROM project_analysis WHERE project_id = ?", (project_id,))
    analysis_row = cursor.fetchone()
    analysis_context = (
        f"Overview: {analysis_row[0]}\n"
        f"Problem Statement: {analysis_row[1]}\n"
        f"Solution Overview: {analysis_row[2]}\n"
        f"Tech Stack Explanation: {analysis_row[3]}\n"
        f"Architecture: {analysis_row[4]}\n"
        f"Frontend Logic: {analysis_row[5]}\n"
        f"Backend Logic: {analysis_row[6]}\n"
        f"Database: {analysis_row[7]}\n"
        f"API Flows: {analysis_row[8]}\n"
        f"Limitations: {analysis_row[9]}\n"
        f"Future Scope: {analysis_row[10]}\n"
    )

    # Get explanations
    cursor.execute("SELECT file_path, file_purpose, importance_reason, explanation FROM code_explanations WHERE project_id = ? ORDER BY explanation_order", (project_id,))
    explanations = cursor.fetchall()
    code_explanations_items = []
    for exp in explanations:
        code_explanations_items.append(
            f"File: {exp[0]}\n"
            f"Purpose: {exp[1] or 'N/A'}\n"
            f"Importance: {exp[2] or 'N/A'}\n"
            f"Explanation: {exp[3] or 'N/A'}\n"
        )
    code_explanations_context = "\n".join(code_explanations_items)

    # Delete existing presentation scripts for this project to start fresh
    cursor.execute("DELETE FROM presentation_scripts WHERE project_id = ?", (project_id,))
    conn.commit()

    # Generate and insert all 7 script types
    for script_type, duration_val in SCRIPT_TYPES.items():
        print(f"  Generating script for type: {script_type}...")
        ai_data = _mock_presentation_script(
            project_name=project_name,
            tech_stack=tech_stack,
            script_type=script_type,
            analysis_context=analysis_context,
            code_explanations_context=code_explanations_context
        )
        script_content = ai_data["script_content"]
        
        cursor.execute(
            "INSERT INTO presentation_scripts (project_id, script_type, duration, script_content) VALUES (?, ?, ?, ?)",
            (project_id, script_type, duration_val, script_content)
        )
        conn.commit()

print("Successfully pre-populated all valid projects in the database!")
conn.close()
