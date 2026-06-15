import sys
import sqlite3
import os

# Adjust path to import backend
sys.path.append(r"C:\Users\Admin\OneDrive\Desktop\unix.project")

from backend.services.ai_service import _mock_project_score

db_path = r"C:\Users\Admin\OneDrive\Desktop\unix.project\project_defense.db"
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Get all projects
cursor.execute("SELECT id, project_name, tech_stack FROM projects")
projects = cursor.fetchall()

# Delete existing project scores to regenerate dynamically
cursor.execute("DELETE FROM project_scores")
conn.commit()
print("Cleared existing project scores.")

for project in projects:
    project_id, project_name, tech_stack = project
    print(f"Generating dynamic score for project: {project_name} (ID: {project_id})")
    
    score_data = _mock_project_score(project_name, tech_stack)
    
    import json
    strengths_str = json.dumps(score_data["strengths"])
    weaknesses_str = json.dumps(score_data["weaknesses"])
    missing_features_str = json.dumps(score_data["missing_features"])
    improvement_plan_str = json.dumps(score_data["improvement_plan"])
    quick_fixes_str = json.dumps(score_data["quick_fixes"])
    advanced_improvements_str = json.dumps(score_data["advanced_improvements"])
    
    cursor.execute(
        """
        INSERT INTO project_scores (project_id, predicted_score, grade_label, strengths, weaknesses, missing_features, improvement_plan, quick_fixes, advanced_improvements, final_recommendation)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            project_id,
            score_data["predicted_score"],
            score_data["grade_label"],
            strengths_str,
            weaknesses_str,
            missing_features_str,
            improvement_plan_str,
            quick_fixes_str,
            advanced_improvements_str,
            score_data["final_recommendation"]
        )
    )
    conn.commit()

print("Successfully pre-populated project scores!")
conn.close()
