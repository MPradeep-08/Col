from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, List, Any
from datetime import datetime

class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=100)
    role: str = Field(default="candidate")
    company_name: str = Field(default="", max_length=200)
    job_title: str = Field(default="", max_length=100)
    phone: str = Field(default="", max_length=20)
    department: str = Field(default="", max_length=100)
    employee_id: str = Field(default="", max_length=50)

    @validator('full_name')
    def name_must_be_real(cls, v):
        if not any(c.isalpha() for c in v):
            raise ValueError('Name must contain letters')
        return v.strip()

    @validator('password')
    def password_strength(cls, v):
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain uppercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain a number')
        return v

    @validator('role')
    def valid_role(cls, v):
        allowed = ['candidate', 'hr', 'employee', 'admin']
        if v not in allowed:
            raise ValueError(f'Role must be one of: {", ".join(allowed)}')
        return v

class UserCreateAdmin(RegisterRequest):
    pass

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: int
    email: EmailStr
    role: str
    full_name: str
    class Config:
        from_attributes = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class PasswordResetRequest(BaseModel):
    email: EmailStr

class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str

class JobCreate(BaseModel):
    title: str = Field(min_length=5, max_length=200)
    description: str = Field(min_length=50)
    requirements: str = Field(min_length=20)
    department: str = Field(min_length=2)
    location: str = Field(min_length=2)
    salary_range: str = Field(min_length=3)

class JobResponse(BaseModel):
    id: int
    title: str
    description: str
    requirements: str
    department: str
    location: str
    salary_range: str
    status: str
    is_active: bool
    created_at: datetime
    class Config:
        from_attributes = True

class CandidateResponse(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: str
    phone: Optional[str]
    status: str
    ai_score: float
    created_at: datetime
    class Config:
        from_attributes = True

class CandidateProfileUpdate(BaseModel):
    full_name: str
    email: EmailStr
    phone: Optional[str] = None

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    password: Optional[str] = Field(None, min_length=8)

class ApplicationResponse(BaseModel):
    id: int
    status: str
    applied_at: datetime
    job_id: Optional[int] = None
    job_title: Optional[str] = None
    score: Optional[float] = None
    
    class Config:
        from_attributes = True

class InterviewSubmit(BaseModel):
    interview_id: int
    answers_dict: dict

class ChatbotRequest(BaseModel):
    message: str

class NotificationResponse(BaseModel):
    id: int
    title: str
    message: str
    is_read: bool
    created_at: datetime
    class Config:
        from_attributes = True

class OnboardEmployeeRequest(BaseModel):
    user_id: int
    department: str
    position: str
    hire_date: datetime
    salary: float

class InterviewCreate(BaseModel):
    candidate_id: int
    scheduled_at: datetime
    job_id: Optional[int] = None
    interviewer_id: Optional[int] = 1
    status: Optional[str] = "scheduled"
    interview_type: Optional[str] = "virtual"
    duration_minutes: Optional[int] = 45
    location: Optional[str] = "Video Call"
    notes: Optional[str] = ""

    class Config:
        extra = "allow"

class InterviewResponse(BaseModel):
    id: int
    candidate_id: int
    job_id: Optional[int]
    interviewer_id: Optional[int]
    scheduled_at: datetime
    status: str
    interview_type: str
    duration_minutes: int
    location: str
    notes: Optional[str]
    questions_json: Optional[str] = None
    candidate: Optional[CandidateResponse] = None
    job: Optional[JobResponse] = None
    
    class Config:
        from_attributes = True
