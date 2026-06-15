import sys
import sqlite3
import os

# Adjust path to import backend
sys.path.append(r"C:\Users\Admin\OneDrive\Desktop\unix.project")

from backend.services.ai_service import _mock_viva_questions

db_path = r"C:\Users\Admin\OneDrive\Desktop\unix.project\project_defense.db"
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Get all projects
cursor.execute("SELECT id, project_name, tech_stack FROM projects")
projects = cursor.fetchall()

# Delete existing viva questions for all projects
cursor.execute("DELETE FROM viva_questions")
conn.commit()
print("Cleared existing viva questions.")

for project in projects:
    project_id, project_name, tech_stack = project
    print(f"Generating 10 mock viva questions for project: {project_name} (ID: {project_id})")
    
    ai_data = _mock_viva_questions(project_name, tech_stack)
    questions = ai_data["questions"]
    
    for q in questions:
        cursor.execute(
            """
            INSERT INTO viva_questions (project_id, question, ideal_answer, category, difficulty, reason, follow_up_question, is_learned)
            VALUES (?, ?, ?, ?, ?, ?, ?, 0)
            """,
            (
                project_id,
                q["question"],
                q["ideal_answer"],
                q["category"],
                q["difficulty"],
                q["reason"],
                q["follow_up_question"]
            )
        )
    conn.commit()

print("Successfully pre-populated 10 viva questions for all projects!")
conn.close()
