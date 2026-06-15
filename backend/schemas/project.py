from pydantic import BaseModel, HttpUrl, Field
from datetime import datetime
from typing import List, Optional

class ProjectCreate(BaseModel):
    repo_url: str = Field(..., description="GitHub repository URL")
    project_name: str = Field(..., min_length=2, max_length=100, description="Name to display for the project")

class RepoFileOut(BaseModel):
    id: int
    file_path: str
    file_type: Optional[str] = None
    importance_score: int
    reason: Optional[str] = None

    class Config:
        from_attributes = True

class ProjectOut(BaseModel):
    id: int
    user_id: int
    repo_url: str
    repo_owner: str
    repo_name: str
    project_name: str
    description: Optional[str] = None
    tech_stack: str
    main_branch: str
    created_at: datetime

    class Config:
        from_attributes = True

class DashboardProjectOut(ProjectOut):
    viva_count: int = 0
    script_count: int = 0
    score: Optional[int] = None
    grade_label: Optional[str] = None

    class Config:
        from_attributes = True

class ProjectAnalysisOut(BaseModel):
    id: int
    project_id: int
    overview: str
    problem_statement: str
    solution_overview: str
    target_users: str
    main_features: str
    tech_stack_explanation: str
    architecture_explanation: str
    frontend_explanation: str
    backend_explanation: str
    database_explanation: str
    api_flow_explanation: str
    limitations: str
    future_scope: str
    created_at: datetime

    class Config:
        from_attributes = True

class ProjectDetailOut(ProjectOut):
    readme_content: Optional[str] = None
    files: List[RepoFileOut] = []
    analysis: Optional[ProjectAnalysisOut] = None

    class Config:
        from_attributes = True

class CodeExplanationOut(BaseModel):
    id: int
    project_id: int
    file_path: str
    file_purpose: Optional[str] = None
    importance_reason: Optional[str] = None
    explanation: Optional[str] = None
    presentation_script: Optional[str] = None
    viva_questions: Optional[str] = None
    explanation_order: int
    created_at: datetime

    class Config:
        from_attributes = True

class ExplainFileRequest(BaseModel):
    file_path: str

class VivaQuestionOut(BaseModel):
    id: int
    project_id: int
    question: str
    ideal_answer: str
    category: str
    difficulty: str
    reason: Optional[str] = None
    follow_up_question: Optional[str] = None
    is_learned: bool
    created_at: datetime

    class Config:
        from_attributes = True

class VivaQuestionToggleLearn(BaseModel):
    is_learned: bool

class EvaluateAnswerRequest(BaseModel):
    question_id: int
    user_answer: str

class VivaSessionOut(BaseModel):
    id: int
    user_id: int
    project_id: int
    question_id: int
    user_answer: str
    score: int
    feedback: Optional[str] = None
    correct_points: Optional[str] = None
    missing_points: Optional[str] = None
    improved_answer: Optional[str] = None
    confidence_feedback: Optional[str] = None
    suggestion: Optional[str] = None
    follow_up_question: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class VivaReportOut(BaseModel):
    average_score: float
    best_category: str
    weak_category: str
    questions_attempted: int
    improvement_areas: List[str]

class PresentationScriptGenerateRequest(BaseModel):
    script_type: str

class PresentationScriptOut(BaseModel):
    id: int
    project_id: int
    script_type: str
    duration: Optional[str] = None
    script_content: str
    created_at: datetime

    class Config:
        from_attributes = True

class ProjectScoreOut(BaseModel):
    id: int
    project_id: int
    predicted_score: int
    grade_label: str
    strengths: List[str]
    weaknesses: List[str]
    missing_features: List[str]
    improvement_plan: List[str]
    quick_fixes: List[str]
    advanced_improvements: List[str]
    final_recommendation: str
    created_at: datetime

    class Config:
        from_attributes = True



