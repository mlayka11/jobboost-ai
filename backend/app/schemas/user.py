from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, EmailStr, field_validator
import re


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long")
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[0-9]", v):
            raise ValueError("Password must contain at least one digit")
        return v

    @field_validator("full_name")
    @classmethod
    def full_name_not_empty(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Full name cannot be empty")
        if len(v) > 255:
            raise ValueError("Full name too long")
        return v


class UserUpdate(BaseModel):
    full_name: str | None = None
    job_title: str | None = None
    bio: str | None = None

    @field_validator("bio")
    @classmethod
    def bio_max_length(cls, v: str | None) -> str | None:
        if v and len(v) > 1000:
            raise ValueError("Bio must be under 1000 characters")
        return v


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long")
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[0-9]", v):
            raise ValueError("Password must contain at least one digit")
        return v


class UserOut(BaseModel):
    id: UUID
    email: str
    full_name: str
    job_title: str | None
    bio: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class UserStats(BaseModel):
    total_documents: int
    total_analyses: int
    total_applications: int
    analyses_by_type: dict[str, int]
    applications_by_status: dict[str, int]
    avg_cv_score: float | None


class CareerRecommendation(BaseModel):
    id: str
    title: str
    detail: str
    priority: int
    route: str
    category: str
    accent: str


class AccessTokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenPair(AccessTokenOut):
    access_token: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str
