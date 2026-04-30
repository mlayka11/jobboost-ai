from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, field_validator


VALID_DIFFICULTIES = {"easy", "medium", "hard"}
VALID_OUTCOMES = {"offer", "rejected", "withdrew", "pending"}


class InterviewReportCreate(BaseModel):
    company_name: str
    job_title: str
    questions: list[str]
    difficulty: str | None = None
    outcome: str | None = None
    interview_date: date | None = None
    is_anonymous: bool = True

    @field_validator("company_name", "job_title")
    @classmethod
    def not_empty(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Field cannot be empty")
        if len(v) > 255:
            raise ValueError("Field must be under 255 characters")
        return v

    @field_validator("questions")
    @classmethod
    def at_least_one(cls, v: list[str]) -> list[str]:
        cleaned = [q.strip() for q in v if q.strip()]
        if not cleaned:
            raise ValueError("At least one question is required")
        if len(cleaned) > 50:
            raise ValueError("Maximum 50 questions per report")
        return cleaned

    @field_validator("difficulty")
    @classmethod
    def valid_difficulty(cls, v: str | None) -> str | None:
        if v and v not in VALID_DIFFICULTIES:
            raise ValueError(f"difficulty must be one of: {', '.join(VALID_DIFFICULTIES)}")
        return v

    @field_validator("outcome")
    @classmethod
    def valid_outcome(cls, v: str | None) -> str | None:
        if v and v not in VALID_OUTCOMES:
            raise ValueError(f"outcome must be one of: {', '.join(VALID_OUTCOMES)}")
        return v


class InterviewReportOut(BaseModel):
    id: UUID
    company_name: str
    job_title: str
    questions: list[str]
    difficulty: str | None
    outcome: str | None
    interview_date: date | None
    is_anonymous: bool
    submitted_by: str | None  # populated from user.full_name if not anonymous
    created_at: datetime
    is_own: bool = False  # true if the current user submitted this report

    model_config = {"from_attributes": True}


class InterviewReportPublicOut(BaseModel):
    id: UUID
    company_name: str
    job_title: str
    questions: list[str]
    difficulty: str | None
    outcome: str | None
    interview_date: date | None
    submitted_by: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
