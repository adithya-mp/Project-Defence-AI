from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models.user import User
from ..models.project import Project, ProjectAnalysis, CodeExplanation, PresentationScript
from ..schemas.project import PresentationScriptOut, PresentationScriptGenerateRequest
from .auth import get_current_user
from ..services.ai_service import generate_presentation_script, AIServiceError

router = APIRouter(prefix="/presentation", tags=["Presentation Script Generator"])

# Valid script types and durations mapping
SCRIPT_TYPES = {
    "1-minute project introduction": "1 min",
    "3-minute project explanation": "3 mins",
    "5-minute full presentation": "5 mins",
    "10-minute detailed presentation": "10 mins",
    "Slide-wise explanation": "Slide-wise",
    "Code walkthrough script": "Walkthrough",
    "Conclusion and future scope script": "Conclusion"
}

@router.post("/{project_id}/generate", response_model=PresentationScriptOut)
def generate_script(
    project_id: int,
    payload: PresentationScriptGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify project exists and user owns it
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    # Validate script type
    script_type = payload.script_type
    if script_type not in SCRIPT_TYPES:
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid script type. Must be one of: {list(SCRIPT_TYPES.keys())}"
        )

    # 1. Check for ProjectAnalysis (Phase 3 pre-requisite)
    analysis = db.query(ProjectAnalysis).filter(ProjectAnalysis.project_id == project_id).first()
    if not analysis:
        raise HTTPException(
            status_code=400,
            detail="Project Analysis is missing. Please generate the project overview analysis first."
        )

    # 2. Check for CodeExplanations (Phase 4 pre-requisite)
    explanations = db.query(CodeExplanation).filter(CodeExplanation.project_id == project_id).all()
    if not explanations:
        raise HTTPException(
            status_code=400,
            detail="Code walkthrough has not been generated yet. Please generate important files explanations first."
        )

    # Compile analysis context string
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

    # Compile code walkthrough explanations context string
    code_explanations_items = []
    for exp in sorted(explanations, key=lambda x: x.explanation_order):
        code_explanations_items.append(
            f"File: {exp.file_path}\n"
            f"Purpose: {exp.file_purpose or 'N/A'}\n"
            f"Importance: {exp.importance_reason or 'N/A'}\n"
            f"Explanation: {exp.explanation or 'N/A'}\n"
        )
    code_explanations_context = "\n".join(code_explanations_items)

    try:
        # Call AI service
        ai_data = generate_presentation_script(
            project_name=project.project_name,
            tech_stack=project.tech_stack,
            analysis_context=analysis_context,
            code_explanations_context=code_explanations_context,
            script_type=script_type
        )
        
        script_content = ai_data["script_content"]
        duration_val = SCRIPT_TYPES[script_type]

        # Check if script type already exists (overwrite policy)
        existing_script = db.query(PresentationScript).filter(
            PresentationScript.project_id == project_id,
            PresentationScript.script_type == script_type
        ).first()

        if existing_script:
            existing_script.script_content = script_content
            existing_script.duration = duration_val
            db.commit()
            db.refresh(existing_script)
            return existing_script
        else:
            new_script = PresentationScript(
                project_id=project_id,
                script_type=script_type,
                duration=duration_val,
                script_content=script_content
            )
            db.add(new_script)
            db.commit()
            db.refresh(new_script)
            return new_script

    except AIServiceError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Unexpected error during presentation script generation: {str(e)}")

@router.get("/{project_id}/scripts", response_model=List[PresentationScriptOut])
def get_presentation_scripts(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    scripts = db.query(PresentationScript).filter(PresentationScript.project_id == project_id).all()
    return scripts
