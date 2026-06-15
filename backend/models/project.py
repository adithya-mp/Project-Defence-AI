from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    repo_url = Column(String, nullable=False)
    repo_owner = Column(String, nullable=False)
    repo_name = Column(String, nullable=False)
    project_name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    tech_stack = Column(String, nullable=False)  # Comma-separated list of tech stack components
    main_branch = Column(String, default="main", nullable=False)
    readme_content = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="projects")
    files = relationship("RepoFile", back_populates="project", cascade="all, delete-orphan")
    analysis = relationship("ProjectAnalysis", back_populates="project", uselist=False, cascade="all, delete-orphan")
    code_explanations = relationship("CodeExplanation", back_populates="project", cascade="all, delete-orphan")
    viva_questions = relationship("VivaQuestion", back_populates="project", cascade="all, delete-orphan")
    viva_sessions = relationship("VivaSession", back_populates="project", cascade="all, delete-orphan")
    presentation_scripts = relationship("PresentationScript", back_populates="project", cascade="all, delete-orphan")
    score = relationship("ProjectScore", back_populates="project", uselist=False, cascade="all, delete-orphan")

class RepoFile(Base):
    __tablename__ = "repo_files"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    file_path = Column(String, nullable=False)
    file_type = Column(String, nullable=True)
    importance_score = Column(Integer, default=0)
    reason = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    project = relationship("Project", back_populates="files")

class ProjectAnalysis(Base):
    __tablename__ = "project_analysis"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), unique=True, nullable=False)
    overview = Column(Text, nullable=False)
    problem_statement = Column(Text, nullable=False)
    solution_overview = Column(Text, nullable=False)
    target_users = Column(Text, nullable=False)
    main_features = Column(Text, nullable=False)
    tech_stack_explanation = Column(Text, nullable=False)
    architecture_explanation = Column(Text, nullable=False)
    frontend_explanation = Column(Text, nullable=False)
    backend_explanation = Column(Text, nullable=False)
    database_explanation = Column(Text, nullable=False)
    api_flow_explanation = Column(Text, nullable=False)
    limitations = Column(Text, nullable=False)
    future_scope = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    project = relationship("Project", back_populates="analysis")

class CodeExplanation(Base):
    __tablename__ = "code_explanations"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    file_path = Column(String, nullable=False)
    file_purpose = Column(String, nullable=True)
    importance_reason = Column(Text, nullable=True)
    explanation = Column(Text, nullable=True)
    presentation_script = Column(Text, nullable=True)
    viva_questions = Column(Text, nullable=True)
    explanation_order = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    project = relationship("Project", back_populates="code_explanations")

class VivaQuestion(Base):
    __tablename__ = "viva_questions"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    question = Column(Text, nullable=False)
    ideal_answer = Column(Text, nullable=False)
    category = Column(String, nullable=False)
    difficulty = Column(String, nullable=False)  # easy / medium / hard
    reason = Column(Text, nullable=True)
    follow_up_question = Column(Text, nullable=True)
    is_learned = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    project = relationship("Project", back_populates="viva_questions")
    sessions = relationship("VivaSession", back_populates="question", cascade="all, delete-orphan")

class VivaSession(Base):
    __tablename__ = "viva_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    question_id = Column(Integer, ForeignKey("viva_questions.id", ondelete="CASCADE"), nullable=False)
    user_answer = Column(Text, nullable=False)
    score = Column(Integer, nullable=False)
    feedback = Column(Text, nullable=True)
    correct_points = Column(Text, nullable=True)
    missing_points = Column(Text, nullable=True)
    improved_answer = Column(Text, nullable=True)
    confidence_feedback = Column(Text, nullable=True)
    suggestion = Column(Text, nullable=True)
    follow_up_question = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="viva_sessions")
    project = relationship("Project", back_populates="viva_sessions")
    question = relationship("VivaQuestion", back_populates="sessions")

class PresentationScript(Base):
    __tablename__ = "presentation_scripts"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    script_type = Column(String, nullable=False)
    duration = Column(String, nullable=True)
    script_content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    project = relationship("Project", back_populates="presentation_scripts")

class ProjectScore(Base):
    __tablename__ = "project_scores"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), unique=True, nullable=False)
    predicted_score = Column(Integer, nullable=False)
    grade_label = Column(String, nullable=False)
    strengths = Column(Text, nullable=False)
    weaknesses = Column(Text, nullable=False)
    missing_features = Column(Text, nullable=False)
    improvement_plan = Column(Text, nullable=False)
    quick_fixes = Column(Text, nullable=False)
    advanced_improvements = Column(Text, nullable=False)
    final_recommendation = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    project = relationship("Project", back_populates="score")



