from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, List, Any
from datetime import datetime, timezone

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
    token: str = Field(min_length=1)
    new_password: str = Field(min_length=8, max_length=100)

    @validator('new_password')
    def new_password_strength(cls, v):
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one number')
        return v

class JobCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=5)
    requirements: str = Field(min_length=5)
    department: str = Field(min_length=2)
    location: str = Field(min_length=2)
    salary_range: str = Field(min_length=1)
    is_active: Optional[bool] = True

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
    full_name: str = Field(min_length=2)
    email: EmailStr
    phone: Optional[str] = Field(None, pattern=r'^\+?1?\d{9,15}$')

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    password: Optional[str] = Field(None, min_length=8)

    @validator('role')
    def valid_role(cls, v):
        if v is None:
            return v
        allowed = ['admin', 'hr', 'candidate', 'employee']
        if v not in allowed:
            raise ValueError(f'Role must be one of: {", ".join(allowed)}')
        return v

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
    interview_id: int = Field(gt=0)
    answers_dict: dict

    @validator('answers_dict')
    def answers_not_empty(cls, v):
        if not v:
            raise ValueError('Answers cannot be empty')
        return v

class ChatbotRequest(BaseModel):
    # Strip leading/trailing whitespace; enforce non-empty and max length to prevent abuse
    message: str = Field(min_length=1, max_length=2000)

    @validator('message')
    def message_not_blank(cls, v):
        if not v.strip():
            raise ValueError('Message cannot be empty or whitespace only')
        return v.strip()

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
    department: str = Field(min_length=2)
    position: str = Field(min_length=2)
    hire_date: datetime
    salary: float = Field(gt=0)

# Allowed leave types for validation
_LEAVE_TYPES = ['annual', 'sick', 'casual', 'maternity', 'emergency']

class LeaveRequestCreate(BaseModel):
    leave_type: str = Field(min_length=2, max_length=50)
    start_date: datetime
    end_date: datetime
    reason: Optional[str] = Field(None, max_length=500)

    @validator('leave_type')
    def valid_leave_type(cls, v):
        if v.lower() not in _LEAVE_TYPES:
            raise ValueError(f'Leave type must be one of: {", ".join(_LEAVE_TYPES)}')
        return v.lower()

    @validator('end_date')
    def end_after_start(cls, v, values):
        if 'start_date' in values and v < values['start_date']:
            raise ValueError('End date must be on or after start date')
        return v

    @validator('start_date')
    def start_not_in_past(cls, v):
        # Allow today but not past dates (compare date only)
        today = datetime.now().date()
        if v.date() < today:
            raise ValueError('Leave start date cannot be in the past')
        return v

class InterviewCreate(BaseModel):
    candidate_id: int = Field(gt=0)
    scheduled_at: datetime
    job_id: Optional[int] = None
    interviewer_id: Optional[int] = 1
    status: Optional[str] = "scheduled"
    interview_type: Optional[str] = "virtual"
    duration_minutes: Optional[int] = Field(45, ge=15, le=480)  # 15 min to 8 hours
    location: Optional[str] = "Video Call"
    notes: Optional[str] = Field("", max_length=1000)

    @validator('scheduled_at')
    def scheduled_not_in_past(cls, v):
        # Allow any time today or in the future
        today = datetime.now().date()
        # Make v timezone-naive for comparison if it carries tz info
        v_naive = v.replace(tzinfo=None) if v.tzinfo else v
        if v_naive.date() < today:
            raise ValueError('Interview cannot be scheduled in the past')
        return v

    @validator('interview_type')
    def valid_interview_type(cls, v):
        if v is None:
            return v
        allowed = ['virtual', 'in-person', 'phone']
        if v.lower() not in allowed:
            raise ValueError(f'Interview type must be one of: {", ".join(allowed)}')
        return v.lower()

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
    answers_json: Optional[str] = None
    ai_feedback: Optional[str] = None
    score: Optional[float] = 0.0
    candidate: Optional[CandidateResponse] = None
    job: Optional[JobResponse] = None
    
    class Config:
        from_attributes = True
