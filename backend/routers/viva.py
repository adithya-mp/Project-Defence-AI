from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models.user import User
from ..models.project import Project, ProjectAnalysis, CodeExplanation, RepoFile, VivaQuestion, VivaSession
from ..schemas.project import (
    VivaQuestionOut,
    VivaQuestionToggleLearn,
    EvaluateAnswerRequest,
    VivaSessionOut,
    VivaReportOut
)
from .auth import get_current_user
from ..services.ai_service import generate_viva_questions, evaluate_viva_answer, AIServiceError

router = APIRouter(prefix="/viva", tags=["Viva Question Generator"])

@router.post("/{project_id}/generate", response_model=List[VivaQuestionOut])
def generate_viva(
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

    # Check for existing questions
    existing = db.query(VivaQuestion).filter(VivaQuestion.project_id == project_id).all()
    if existing and not regenerate:
        return existing

    if existing:
        db.query(VivaQuestion).filter(VivaQuestion.project_id == project_id).delete()
        db.commit()

    # Retrieve associated details to build the prompt context
    analysis = db.query(ProjectAnalysis).filter(ProjectAnalysis.project_id == project_id).first()
    overview_analysis_str = ""
    if analysis:
        overview_analysis_str = (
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
    else:
        overview_analysis_str = "No structured overview analysis details available yet."

    explanations = db.query(CodeExplanation).filter(CodeExplanation.project_id == project_id).all()
    file_explanations_items = []
    for f in explanations:
        file_explanations_items.append(
            f"File: {f.file_path}\n"
            f"Importance Reason: {f.importance_reason}\n"
            f"Purpose: {f.file_purpose or 'N/A'}\n"
            f"Detailed Explanation: {f.explanation or 'N/A'}\n"
        )
    file_explanations_str = "\n".join(file_explanations_items) if file_explanations_items else "No detailed code explanations generated yet."

    repo_files = db.query(RepoFile).filter(RepoFile.project_id == project_id).all()
    file_tree_str = "\n".join([f.file_path for f in repo_files]) if repo_files else "Empty file tree."

    try:
        ai_data = generate_viva_questions(
            repo_name=project.repo_name,
            tech_stack=project.tech_stack,
            readme_content=project.readme_content or "",
            file_tree=file_tree_str,
            overview_analysis_str=overview_analysis_str,
            file_explanations_str=file_explanations_str
        )
        
        questions_to_add = []
        for q in ai_data.get("questions", []):
            questions_to_add.append(
                VivaQuestion(
                    project_id=project_id,
                    question=q["question"],
                    ideal_answer=q["ideal_answer"],
                    category=q["category"],
                    difficulty=q["difficulty"],
                    reason=q.get("reason"),
                    follow_up_question=q.get("follow_up_question")
                )
            )
            
        db.bulk_save_objects(questions_to_add)
        db.commit()
        
        return db.query(VivaQuestion).filter(VivaQuestion.project_id == project_id).all()

    except AIServiceError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Unexpected error during viva generation: {str(e)}")

@router.get("/{project_id}/questions", response_model=List[VivaQuestionOut])
def get_viva_questions(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    questions = db.query(VivaQuestion).filter(VivaQuestion.project_id == project_id).all()
    return questions

@router.get("/{project_id}/questions/{question_id}", response_model=VivaQuestionOut)
def get_viva_question_detail(
    project_id: int,
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    question = db.query(VivaQuestion).filter(
        VivaQuestion.project_id == project_id,
        VivaQuestion.id == question_id
    ).first()
    
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
        
    return question

@router.patch("/{project_id}/questions/{question_id}/learn", response_model=VivaQuestionOut)
def toggle_question_learned(
    project_id: int,
    question_id: int,
    payload: VivaQuestionToggleLearn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    question = db.query(VivaQuestion).filter(
        VivaQuestion.project_id == project_id,
        VivaQuestion.id == question_id
    ).first()
    
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    question.is_learned = payload.is_learned
    db.commit()
    db.refresh(question)
    return question

@router.post("/{project_id}/evaluate-answer", response_model=VivaSessionOut)
def evaluate_student_answer(
    project_id: int,
    payload: EvaluateAnswerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    question = db.query(VivaQuestion).filter(
        VivaQuestion.project_id == project_id,
        VivaQuestion.id == payload.question_id
    ).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    try:
        eval_result = evaluate_viva_answer(
            project_name=project.project_name,
            tech_stack=project.tech_stack,
            question=question.question,
            ideal_answer=question.ideal_answer,
            user_answer=payload.user_answer
        )
        
        session = VivaSession(
            user_id=current_user.id,
            project_id=project_id,
            question_id=payload.question_id,
            user_answer=payload.user_answer,
            score=eval_result["score"],
            feedback=eval_result.get("confidence_feedback"),
            correct_points=eval_result.get("correct_points"),
            missing_points=eval_result.get("missing_points"),
            improved_answer=eval_result.get("improved_answer"),
            confidence_feedback=eval_result.get("confidence_feedback"),
            suggestion=eval_result.get("suggestion"),
            follow_up_question=eval_result.get("follow_up_question")
        )
        
        # Mark question as learned if score >= 7
        if eval_result["score"] >= 7:
            question.is_learned = True
            
        db.add(session)
        db.commit()
        db.refresh(session)
        return session

    except AIServiceError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Unexpected error during answer evaluation: {str(e)}")

@router.get("/{project_id}/sessions", response_model=List[VivaSessionOut])
def get_viva_sessions(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    sessions = db.query(VivaSession).filter(VivaSession.project_id == project_id).order_by(VivaSession.created_at.desc()).all()
    return sessions

@router.get("/session/{session_id}", response_model=VivaSessionOut)
def get_viva_session_detail(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    session = db.query(VivaSession).filter(VivaSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
        
    project = db.query(Project).filter(Project.id == session.project_id).first()
    if not project or project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this session")

    return session

@router.get("/{project_id}/report", response_model=VivaReportOut)
def get_viva_report(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project.user_id != current_user.id:
        raise HTTPException(status_code=433, detail="Not authorized to access this project")

    # Fetch all questions to associate categories and keep track of all questions
    questions = db.query(VivaQuestion).filter(VivaQuestion.project_id == project_id).all()
    q_map = {q.id: q for q in questions}

    # Fetch all sessions for the project
    sessions = db.query(VivaSession).filter(VivaSession.project_id == project_id).all()

    # Get the latest attempt for each unique question
    latest_attempts = {}
    for s in sessions:
        if s.question_id not in q_map:
            continue
        # Replace if this one is newer or we don't have one yet
        if s.question_id not in latest_attempts or s.created_at > latest_attempts[s.question_id].created_at:
            latest_attempts[s.question_id] = s

    questions_attempted = len(latest_attempts)

    if not latest_attempts:
        return VivaReportOut(
            average_score=0.0,
            best_category="N/A",
            weak_category="N/A",
            questions_attempted=0,
            improvement_areas=["No sessions attempted yet. Start practicing with viva questions to see your progress report."]
        )

    total_score = sum(s.score for s in latest_attempts.values())
    average_score = round(total_score / questions_attempted, 2)

    # Group latest attempts by category
    category_scores = {} # category -> list of scores
    for q_id, s in latest_attempts.items():
        cat = q_map[q_id].category
        if cat not in category_scores:
            category_scores[cat] = []
        category_scores[cat].append(s.score)

    category_averages = {}
    for cat, scores in category_scores.items():
        category_averages[cat] = sum(scores) / len(scores)

    # Find best and weak category
    best_category = "N/A"
    weak_category = "N/A"
    if category_averages:
        best_category = max(category_averages, key=category_averages.get)
        weak_category = min(category_averages, key=category_averages.get)

    # Recommended study areas: categories where average score < 7
    improvement_areas = []
    for cat, avg in category_averages.items():
        if avg < 7.0:
            improvement_areas.append(
                f"Revise {cat} questions: current average score is {round(avg, 1)}/10"
            )
            
    if not improvement_areas:
        improvement_areas.append("Great job! All attempted categories have an average score of 7.0 or above.")

    return VivaReportOut(
        average_score=average_score,
        best_category=best_category,
        weak_category=weak_category,
        questions_attempted=questions_attempted,
        improvement_areas=improvement_areas
    )
