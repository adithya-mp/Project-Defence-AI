import json
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.user import User
from ..models.project import Project, ProjectAnalysis, CodeExplanation, ProjectScore
from ..schemas.project import ProjectScoreOut
from .auth import get_current_user
from ..services.ai_service import generate_project_score, AIServiceError

router = APIRouter(prefix="/score", tags=["Project Score Evaluation"])

def serialize_score_db_to_out(db_score: ProjectScore) -> ProjectScoreOut:
    return ProjectScoreOut(
        id=db_score.id,
        project_id=db_score.project_id,
        predicted_score=db_score.predicted_score,
        grade_label=db_score.grade_label,
        strengths=json.loads(db_score.strengths or "[]"),
        weaknesses=json.loads(db_score.weaknesses or "[]"),
        missing_features=json.loads(db_score.missing_features or "[]"),
        improvement_plan=json.loads(db_score.improvement_plan or "[]"),
        quick_fixes=json.loads(db_score.quick_fixes or "[]"),
        advanced_improvements=json.loads(db_score.advanced_improvements or "[]"),
        final_recommendation=db_score.final_recommendation,
        created_at=db_score.created_at
    )

@router.post("/{project_id}/generate", response_model=ProjectScoreOut)
def generate_score(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    # Pre-requisite check
    analysis = db.query(ProjectAnalysis).filter(ProjectAnalysis.project_id == project_id).first()
    if not analysis:
        raise HTTPException(
            status_code=400,
            detail="Project Analysis is missing. Please run the project analysis first."
        )

    # Optional walkthrough context
    explanations = db.query(CodeExplanation).filter(CodeExplanation.project_id == project_id).all()
    code_explanations_items = []
    for exp in explanations:
        code_explanations_items.append(
            f"File: {exp.file_path}\n"
            f"Purpose: {exp.file_purpose or 'N/A'}\n"
        )
    code_explanations_context = "\n".join(code_explanations_items) if code_explanations_items else "No detailed file explanations generated yet."

    analysis_context = (
        f"Overview: {analysis.overview}\n"
        f"Problem Statement: {analysis.problem_statement}\n"
        f"Solution Overview: {analysis.solution_overview}\n"
        f"Tech Stack Explanation: {analysis.tech_stack_explanation}\n"
        f"Architecture: {analysis.architecture_explanation}\n"
        f"Frontend Logic: {analysis.frontend_explanation}\n"
        f"Backend Logic: {analysis.backend_explanation}\n"
        f"Database: {analysis.database_explanation}\n"
        f"API Flows: {analysis.api_flow_explanation}\n"
        f"Limitations: {analysis.limitations}\n"
        f"Future Scope: {analysis.future_scope}\n"
    )

    try:
        ai_data = generate_project_score(
            project_name=project.project_name,
            tech_stack=project.tech_stack,
            analysis_context=analysis_context,
            code_explanations_context=code_explanations_context
        )

        existing_score = db.query(ProjectScore).filter(ProjectScore.project_id == project_id).first()

        strengths_str = json.dumps(ai_data.get("strengths", []))
        weaknesses_str = json.dumps(ai_data.get("weaknesses", []))
        missing_features_str = json.dumps(ai_data.get("missing_features", []))
        improvement_plan_str = json.dumps(ai_data.get("improvement_plan", []))
        quick_fixes_str = json.dumps(ai_data.get("quick_fixes", []))
        advanced_improvements_str = json.dumps(ai_data.get("advanced_improvements", []))
        
        if existing_score:
            existing_score.predicted_score = ai_data["predicted_score"]
            existing_score.grade_label = ai_data["grade_label"]
            existing_score.strengths = strengths_str
            existing_score.weaknesses = weaknesses_str
            existing_score.missing_features = missing_features_str
            existing_score.improvement_plan = improvement_plan_str
            existing_score.quick_fixes = quick_fixes_str
            existing_score.advanced_improvements = advanced_improvements_str
            existing_score.final_recommendation = ai_data["final_recommendation"]
            db.commit()
            db.refresh(existing_score)
            return serialize_score_db_to_out(existing_score)
        else:
            new_score = ProjectScore(
                project_id=project_id,
                predicted_score=ai_data["predicted_score"],
                grade_label=ai_data["grade_label"],
                strengths=strengths_str,
                weaknesses=weaknesses_str,
                missing_features=missing_features_str,
                improvement_plan=improvement_plan_str,
                quick_fixes=quick_fixes_str,
                advanced_improvements=advanced_improvements_str,
                final_recommendation=ai_data["final_recommendation"]
            )
            db.add(new_score)
            db.commit()
            db.refresh(new_score)
            return serialize_score_db_to_out(new_score)

    except AIServiceError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Unexpected error during project score evaluation: {str(e)}")

@router.get("/{project_id}", response_model=ProjectScoreOut)
def get_project_score(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    score = db.query(ProjectScore).filter(ProjectScore.project_id == project_id).first()
    if not score:
        raise HTTPException(status_code=404, detail="Score evaluation not yet generated for this project.")

    return serialize_score_db_to_out(score)
