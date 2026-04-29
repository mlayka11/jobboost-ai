from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, field_validator
from app.models.analysis import AnalysisType


class CVAnalysisRequest(BaseModel):
    document_id: UUID
    job_description: str | None = None

    @field_validator("job_description")
    @classmethod
    def job_desc_max(cls, v: str | None) -> str | None:
        if v and len(v) > 5000:
            raise ValueError("Job description must be under 5000 characters")
        return v


class CoverLetterRequest(BaseModel):
    document_id: UUID
    job_description: str
    tone: str = "professional"  # professional | enthusiastic | concise

    @field_validator("job_description")
    @classmethod
    def job_desc_required(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Job description is required for cover letter generation")
        if len(v) > 5000:
            raise ValueError("Job description must be under 5000 characters")
        return v

    @field_validator("tone")
    @classmethod
    def valid_tone(cls, v: str) -> str:
        allowed = {"professional", "enthusiastic", "concise"}
        if v not in allowed:
            raise ValueError(f"Tone must be one of: {', '.join(allowed)}")
        return v


class InterviewPrepRequest(BaseModel):
    document_id: UUID
    job_description: str
    num_questions: int = 10

    @field_validator("num_questions")
    @classmethod
    def valid_num(cls, v: int) -> int:
        if not (1 <= v <= 20):
            raise ValueError("num_questions must be between 1 and 20")
        return v


class CVJobMatchRequest(BaseModel):
    document_id: UUID
    job_description: str

    @field_validator("job_description")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Job description is required")
        return v


class AnswerEvalRequest(BaseModel):
    question: str
    answer: str
    document_id: UUID | None = None

    @field_validator("question", "answer")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Field cannot be empty")
        return v


class TopicInterviewRequest(BaseModel):
    topic: str
    context: str | None = None
    num_questions: int = 10

    @field_validator("topic")
    @classmethod
    def topic_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Topic cannot be empty")
        if len(v) > 200:
            raise ValueError("Topic must be under 200 characters")
        return v

    @field_validator("num_questions")
    @classmethod
    def valid_num(cls, v: int) -> int:
        if not (1 <= v <= 20):
            raise ValueError("num_questions must be between 1 and 20")
        return v


class CodingChallengeRequest(BaseModel):
    document_id: UUID
    job_description: str
    difficulty: str = "medium"

    @field_validator("difficulty")
    @classmethod
    def valid_difficulty(cls, v: str) -> str:
        if v not in {"easy", "medium", "hard"}:
            raise ValueError("difficulty must be easy, medium, or hard")
        return v


class CodeEvalRequest(BaseModel):
    problem_title: str
    problem_description: str
    code: str
    language: str
    execution_result: dict | None = None

    @field_validator("language")
    @classmethod
    def valid_language(cls, v: str) -> str:
        allowed = {"python", "javascript", "java", "cpp"}
        if v not in allowed:
            raise ValueError(f"language must be one of: {', '.join(allowed)}")
        return v


class RunCodeRequest(BaseModel):
    code: str
    language: str
    stdin: str = ""

    @field_validator("language")
    @classmethod
    def valid_language(cls, v: str) -> str:
        allowed = {"python", "javascript", "java", "cpp"}
        if v not in allowed:
            raise ValueError(f"language must be one of: {', '.join(allowed)}")
        return v


class AnalysisOut(BaseModel):
    id: UUID
    analysis_type: AnalysisType
    document_id: UUID | None
    result: dict
    model_used: str
    created_at: datetime

    model_config = {"from_attributes": True}
