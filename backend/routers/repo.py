from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models.user import User
from ..models.project import Project, RepoFile, ProjectAnalysis, CodeExplanation, VivaQuestion, PresentationScript, ProjectScore
from ..schemas.project import ProjectCreate, ProjectOut, DashboardProjectOut, ProjectDetailOut, ProjectAnalysisOut, CodeExplanationOut, ExplainFileRequest
from .auth import get_current_user
from ..services.github import parse_github_url, fetch_repo_meta, fetch_repo_tree, fetch_readme, GitHubServiceError, make_github_request
from ..utils.analyzer import is_ignored, detect_tech_stack, evaluate_file_importance
from ..services.ai_service import generate_project_explanation, AIServiceError, generate_walkthrough_order, generate_file_walkthrough
import os

router = APIRouter(prefix="/repo", tags=["Repository Analysis"])

@router.post("/analyze", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def analyze_repository(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        # 1. Extract owner and repository name
        owner, repo = parse_github_url(payload.repo_url)
    except GitHubServiceError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)

    try:
        # 2. Fetch repository metadata to check existence & access
        meta = fetch_repo_meta(owner, repo)
        main_branch = meta.get("default_branch", "main")
        description = meta.get("description", "")
        
        # 3. Fetch file tree recursively
        tree = fetch_repo_tree(owner, repo, main_branch)
        
        # 4. Filter and process files
        filtered_files = []
        for node in tree:
            if node.get("type") == "blob":  # Only process files, skip folders themselves
                path = node.get("path", "")
                if path and not is_ignored(path):
                    filtered_files.append(path)
                    
        if not filtered_files:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The repository does not contain any valid code files, or they are all ignored."
            )
            
        # 5. Detect tech stack
        detected_stack = detect_tech_stack(filtered_files)
        tech_stack_str = ",".join(detected_stack)
        
        # 6. Fetch README content
        readme_content = fetch_readme(owner, repo)
        
        # 7. Create Project entry
        project = Project(
            user_id=current_user.id,
            repo_url=payload.repo_url,
            repo_owner=owner,
            repo_name=repo,
            project_name=payload.project_name,
            description=description,
            tech_stack=tech_stack_str,
            main_branch=main_branch,
            readme_content=readme_content
        )
        db.add(project)
        db.commit()
        db.refresh(project)
        
        # 8. Create RepoFile entries
        repo_files_to_add = []
        for path in filtered_files:
            _, ext = os.path.splitext(path)
            importance_score, reason = evaluate_file_importance(path)
            
            repo_file = RepoFile(
                project_id=project.id,
                file_path=path,
                file_type=ext.lstrip('.') if ext else "file",
                importance_score=importance_score,
                reason=reason if importance_score > 0 else None
            )
            repo_files_to_add.append(repo_file)
            
        db.bulk_save_objects(repo_files_to_add)
        db.commit()
        
        return project
        
    except GitHubServiceError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An error occurred during repository analysis: {str(e)}"
        )

@router.get("/projects", response_model=List[DashboardProjectOut])
def get_user_projects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    projects = db.query(Project).filter(Project.user_id == current_user.id).order_by(Project.created_at.desc()).all()
    
    dashboard_projects = []
    for p in projects:
        # Count viva questions
        viva_count = db.query(VivaQuestion).filter(VivaQuestion.project_id == p.id).count()
        
        # Count presentation scripts
        script_count = db.query(PresentationScript).filter(PresentationScript.project_id == p.id).count()
        
        # Get score
        score_val = None
        grade_val = "Not Scored"
        if p.score:
            score_val = p.score.predicted_score
            grade_val = p.score.grade_label
            
        dashboard_projects.append({
            "id": p.id,
            "user_id": p.user_id,
            "repo_url": p.repo_url,
            "repo_owner": p.repo_owner,
            "repo_name": p.repo_name,
            "project_name": p.project_name,
            "description": p.description,
            "tech_stack": p.tech_stack,
            "main_branch": p.main_branch,
            "created_at": p.created_at,
            "viva_count": viva_count,
            "script_count": script_count,
            "score": score_val,
            "grade_label": grade_val
        })
        
    return dashboard_projects

@router.get("/projects/{project_id}", response_model=ProjectDetailOut)
def get_project_details(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
        
    if project.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this project"
        )
        
    return project

@router.delete("/projects/{project_id}", status_code=status.HTTP_200_OK)
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
        
    if project.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete this project"
        )
        
    try:
        db.delete(project)
        db.commit()
        return {"message": "Project successfully deleted"}
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An error occurred while deleting the project: {str(e)}"
        )

@router.post("/projects/{project_id}/generate-overview", response_model=ProjectAnalysisOut)
def generate_overview(
    project_id: int,
    regenerate: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    # If analysis already exists and user does not request regenerate, return it
    existing_analysis = db.query(ProjectAnalysis).filter(ProjectAnalysis.project_id == project_id).first()
    if existing_analysis and not regenerate:
        return existing_analysis

    # Retrieve associated files tree and important files details
    all_files = db.query(RepoFile).filter(RepoFile.project_id == project_id).all()
    
    important_files_list = []
    file_tree_list = []
    
    for f in all_files:
        file_tree_list.append(f.file_path)
        if f.importance_score > 0:
            important_files_list.append(
                f"- {f.file_path}: Importance {f.importance_score} (Reason: {f.reason})"
            )
            
    important_files_str = "\n".join(important_files_list) if important_files_list else "No important files flagged."
    file_tree_str = "\n".join(file_tree_list) if file_tree_list else "Empty file tree."

    try:
        # Call Gemini AI Explanation service
        ai_data = generate_project_explanation(
            repo_name=project.repo_name,
            description=project.description,
            tech_stack=project.tech_stack,
            important_files_str=important_files_str,
            file_tree_str=file_tree_str,
            readme_content=project.readme_content or ""
        )
        
        # Save or update database ProjectAnalysis
        if existing_analysis:
            for key, val in ai_data.items():
                setattr(existing_analysis, key, val)
            db.commit()
            db.refresh(existing_analysis)
            return existing_analysis
        else:
            new_analysis = ProjectAnalysis(
                project_id=project_id,
                **ai_data
            )
            db.add(new_analysis)
            db.commit()
            db.refresh(new_analysis)
            return new_analysis
            
    except AIServiceError as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(e)
        )
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An unexpected error occurred during AI analysis: {str(e)}"
        )

@router.get("/projects/{project_id}/analysis", response_model=ProjectAnalysisOut)
def get_project_analysis(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    analysis = db.query(ProjectAnalysis).filter(ProjectAnalysis.project_id == project_id).first()
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="AI project explanation has not been generated yet. Please generate it first."
        )
    return analysis

@router.post("/projects/{project_id}/important-files/generate", response_model=List[CodeExplanationOut])
def generate_important_files(
    project_id: int,
    regenerate: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    # If already generated and not regenerate, return existing
    existing = db.query(CodeExplanation).filter(CodeExplanation.project_id == project_id).order_by(CodeExplanation.explanation_order).all()
    if existing and not regenerate:
        return existing

    if existing:
        db.query(CodeExplanation).filter(CodeExplanation.project_id == project_id).delete()
        db.commit()

    # Fetch files of the project
    files = db.query(RepoFile).filter(RepoFile.project_id == project_id).all()
    if not files:
        raise HTTPException(status_code=400, detail="The repository does not contain any indexed files.")

    # Format files list for Gemini prompt
    file_list_items = []
    for f in files:
        reason_str = f" (Importance Score: {f.importance_score}, Reason: {f.reason})" if f.importance_score > 0 else ""
        file_list_items.append(f"- {f.file_path}{reason_str}")
    file_list_str = "\n".join(file_list_items)

    try:
        ai_order = generate_walkthrough_order(
            repo_name=project.repo_name,
            description=project.description,
            tech_stack=project.tech_stack,
            file_list_str=file_list_str
        )
        
        code_explanations_to_add = []
        for idx, item in enumerate(ai_order.get("ordered_files", [])):
            code_exp = CodeExplanation(
                project_id=project_id,
                file_path=item["file_path"],
                importance_reason=item["importance_reason"],
                explanation_order=idx + 1
            )
            code_explanations_to_add.append(code_exp)
            
        db.bulk_save_objects(code_explanations_to_add)
        db.commit()
        
        # Return sorted list
        return db.query(CodeExplanation).filter(CodeExplanation.project_id == project_id).order_by(CodeExplanation.explanation_order).all()

    except AIServiceError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Unexpected error: {str(e)}")

@router.get("/projects/{project_id}/important-files", response_model=List[CodeExplanationOut])
def get_important_files(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    explanations = db.query(CodeExplanation).filter(CodeExplanation.project_id == project_id).order_by(CodeExplanation.explanation_order).all()
    return explanations

@router.post("/code/{project_id}/explain-file", response_model=CodeExplanationOut)
def explain_file(
    project_id: int,
    payload: ExplainFileRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    explanation_entry = db.query(CodeExplanation).filter(
        CodeExplanation.project_id == project_id,
        CodeExplanation.file_path == payload.file_path
    ).first()

    if not explanation_entry:
        raise HTTPException(status_code=404, detail="File walkthrough order entry not found. Please run order generation first.")

    # 1. Fetch file content from GitHub
    file_content = ""
    try:
        raw_url = f"https://api.github.com/repos/{project.repo_owner}/{project.repo_name}/contents/{payload.file_path}?ref={project.main_branch}"
        file_content = make_github_request(raw_url, raw=True)
    except Exception as e:
        print(f"Skipping raw file fetch for {payload.file_path}: {e}")

    # 2. Get file tree context
    all_files = db.query(RepoFile).filter(RepoFile.project_id == project_id).all()
    file_tree_context = "\n".join([f.file_path for f in all_files])

    try:
        ai_walkthrough = generate_file_walkthrough(
            repo_name=project.repo_name,
            tech_stack=project.tech_stack,
            file_path=payload.file_path,
            importance_reason=explanation_entry.importance_reason or "Key project module",
            file_content=file_content,
            file_tree_context=file_tree_context
        )
        
        explanation_entry.file_purpose = ai_walkthrough.get("file_purpose")
        explanation_entry.explanation = ai_walkthrough.get("explanation")
        explanation_entry.presentation_script = ai_walkthrough.get("presentation_script")
        explanation_entry.viva_questions = ai_walkthrough.get("viva_questions")
        
        db.commit()
        db.refresh(explanation_entry)
        return explanation_entry

    except AIServiceError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Unexpected error: {str(e)}")


