from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Text, Boolean, Float, Index, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
import json
from app.database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="candidate")  # admin, hr, candidate, employee
    is_active = Column(Boolean, default=True)
    mfa_enabled = Column(Boolean, default=False)
    mfa_secret = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships with cascade delete for data integrity
    candidate_profile = relationship("Candidate", back_populates="user", uselist=False, cascade="all, delete-orphan")
    employee_profile = relationship("Employee", back_populates="user", uselist=False, foreign_keys="Employee.user_id", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="user", cascade="all, delete-orphan")
    chatbot_history = relationship("ChatHistory", back_populates="user", cascade="all, delete-orphan")

class Candidate(Base):
    __tablename__ = "candidates"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    full_name = Column(String)
    email = Column(String)
    phone = Column(String, nullable=True)
    resume_path = Column(String, nullable=True)
    resume_text = Column(Text, nullable=True)
    skills = Column(Text, nullable=True) # JSON stored as string or comma separated
    domain = Column(String, nullable=True)
    experience_years = Column(Integer, default=0)
    ai_score = Column(Float, default=0.0) # Overall resume score
    status = Column(String, default="pending") # pending, reviewed, interviewed, accepted, rejected
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="candidate_profile")
    applications = relationship("Application", back_populates="candidate")
    interviews = relationship("Interview", back_populates="candidate")

class Job(Base):
    __tablename__ = "jobs"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(Text)
    requirements = Column(Text)
    department = Column(String)
    location = Column(String)
    salary_range = Column(String)
    status = Column(String, default="open")  # open, closed, draft
    is_active = Column(Boolean, default=True)
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.utcnow)

    applications = relationship("Application", back_populates="job")
    interviews = relationship("Interview", back_populates="job")

class Application(Base):
    __tablename__ = "applications"
    id = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(Integer, ForeignKey("candidates.id", ondelete="CASCADE"))
    job_id = Column(Integer, ForeignKey("jobs.id", ondelete="CASCADE"))
    status = Column(String, default="applied") # applied, reviewing, accepted, rejected
    applied_at = Column(DateTime, default=datetime.utcnow)
    score = Column(Float, default=0.0) # Match score for this specific job

    candidate = relationship("Candidate", back_populates="applications")
    job = relationship("Job", back_populates="applications")
    interview = relationship("Interview", back_populates="application", uselist=False, cascade="all, delete-orphan")

class Interview(Base):
    __tablename__ = "interviews"
    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("applications.id", ondelete="CASCADE"))
    candidate_id = Column(Integer, ForeignKey("candidates.id", ondelete="CASCADE"), nullable=True)
    job_id = Column(Integer, ForeignKey("jobs.id", ondelete="CASCADE"), nullable=True)
    interviewer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    questions_json = Column(Text, nullable=True) # List of question strings or structured list
    answers_json = Column(Text, nullable=True)   # Candidate's responses
    score = Column(Float, default=0.0)
    ai_feedback = Column(Text, nullable=True)
    evaluation_report = Column(Text, nullable=True)
    confidence_level = Column(String, nullable=True)
    missing_skills = Column(Text, nullable=True)
    difficulty_level = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    
    status = Column(String, default="scheduled") # scheduled, in_progress, completed, cancelled
    interview_type = Column(String, default="virtual")
    duration_minutes = Column(Integer, default=45)
    location = Column(String, default="Video Call")
    scheduled_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    application = relationship("Application", back_populates="interview")
    candidate = relationship("Candidate", back_populates="interviews")
    job = relationship("Job", back_populates="interviews")

class Employee(Base):
    __tablename__ = "employees"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    candidate_id = Column(Integer, ForeignKey("candidates.id"), nullable=True)
    department = Column(String)
    position = Column(String)
    salary = Column(Float)
    hire_date = Column(DateTime, default=datetime.utcnow)
    manager_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    user = relationship("User", foreign_keys=[user_id], back_populates="employee_profile")
    leave_requests = relationship("LeaveRequest", back_populates="employee")

class LeaveRequest(Base):
    __tablename__ = "leave_requests"
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"))
    leave_type = Column(String, default="sick") # annual, sick, casual, maternity
    start_date = Column(DateTime)
    end_date = Column(DateTime)
    working_days = Column(Integer)
    reason = Column(Text, nullable=True)
    status = Column(String, default="pending") # pending, approved, rejected
    approved_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    employee = relationship("Employee", back_populates="leave_requests")

class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    title = Column(String)
    message = Column(Text)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String) # CREATE_USER, UPLOAD_RESUME, etc.
    target_type = Column(String) # user, candidate, job
    target_id = Column(Integer, nullable=True)
    details = Column(Text, nullable=True) # JSON or descriptive string
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="audit_logs")

class ChatHistory(Base):
    __tablename__ = "chat_history"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    message = Column(Text, nullable=False)
    response = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="chatbot_history")

# Legacy password resets
class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    token_hash = Column(String, unique=True, index=True)
    expires_at = Column(DateTime)
    used_at = Column(DateTime, nullable=True)
