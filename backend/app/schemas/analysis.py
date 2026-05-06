from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, field_validator, model_validator
from app.models.analysis import AnalysisType
from typing import Any

SUPPORTED_OUTPUT_LANGUAGES = {"en", "fr", "es", "de", "ar", "pt", "it"}


def _validate_output_language(v: str) -> str:
    if v not in SUPPORTED_OUTPUT_LANGUAGES:
        raise ValueError(f"output_language must be one of: {', '.join(sorted(SUPPORTED_OUTPUT_LANGUAGES))}")
    return v


class CVAnalysisRequest(BaseModel):
    document_id: UUID
    job_description: str | None = None
    output_language: str = "en"

    @field_validator("job_description")
    @classmethod
    def job_desc_max(cls, v: str | None) -> str | None:
        if v and len(v) > 5000:
            raise ValueError("Job description must be under 5000 characters")
        return v

    @field_validator("output_language")
    @classmethod
    def valid_lang(cls, v: str) -> str:
        return _validate_output_language(v)


class CoverLetterRequest(BaseModel):
    document_id: UUID
    job_description: str
    tone: str = "professional"
    output_language: str = "en"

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

    @field_validator("output_language")
    @classmethod
    def valid_lang(cls, v: str) -> str:
        return _validate_output_language(v)


class InterviewPrepRequest(BaseModel):
    document_id: UUID
    job_description: str
    num_questions: int = 10
    output_language: str = "en"

    @field_validator("num_questions")
    @classmethod
    def valid_num(cls, v: int) -> int:
        if not (1 <= v <= 20):
            raise ValueError("num_questions must be between 1 and 20")
        return v

    @field_validator("output_language")
    @classmethod
    def valid_lang(cls, v: str) -> str:
        return _validate_output_language(v)


class CVJobMatchRequest(BaseModel):
    document_id: UUID
    job_description: str
    output_language: str = "en"

    @field_validator("job_description")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Job description is required")
        return v

    @field_validator("output_language")
    @classmethod
    def valid_lang(cls, v: str) -> str:
        return _validate_output_language(v)


class AnswerEvalRequest(BaseModel):
    question: str
    answer: str
    document_id: UUID | None = None
    output_language: str = "en"

    @field_validator("question", "answer")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Field cannot be empty")
        return v

    @field_validator("output_language")
    @classmethod
    def valid_lang(cls, v: str) -> str:
        return _validate_output_language(v)


class TopicInterviewRequest(BaseModel):
    topic: str
    context: str | None = None
    num_questions: int = 10
    output_language: str = "en"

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

    @field_validator("output_language")
    @classmethod
    def valid_lang(cls, v: str) -> str:
        return _validate_output_language(v)


class CodingChallengeRequest(BaseModel):
    topic: str
    difficulty: str = "medium"

    @field_validator("topic")
    @classmethod
    def topic_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Topic cannot be empty")
        if len(v) > 200:
            raise ValueError("Topic must be under 200 characters")
        return v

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


class ExtractJobRequest(BaseModel):
    url: str | None = None
    raw_text: str | None = None
    output_language: str = "en"

    @field_validator("url")
    @classmethod
    def valid_url(cls, v: str | None) -> str | None:
        if v is None:
            return v
        v = v.strip()
        if not v:
            return None
        if not v.startswith(("http://", "https://")):
            raise ValueError("URL must start with http:// or https://")
        if len(v) > 2000:
            raise ValueError("URL is too long")
        return v

    @field_validator("raw_text")
    @classmethod
    def valid_raw_text(cls, v: str | None) -> str | None:
        if v is None:
            return v
        v = v.strip()
        if not v:
            return None
        if len(v) > 12000:
            raise ValueError("raw_text must be under 12000 characters")
        return v

    @model_validator(mode="after")
    def has_source(self) -> "ExtractJobRequest":
        if not self.url and not self.raw_text:
            raise ValueError("Provide either url or raw_text")
        return self

    @field_validator("output_language")
    @classmethod
    def valid_lang(cls, v: str) -> str:
        return _validate_output_language(v)


class ColdEmailRequest(BaseModel):
    document_id: UUID
    job_description: str
    output_language: str = "en"

    @field_validator("job_description")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Job description is required")
        if len(v) > 5000:
            raise ValueError("Job description must be under 5000 characters")
        return v

    @field_validator("output_language")
    @classmethod
    def valid_lang(cls, v: str) -> str:
        return _validate_output_language(v)


class ATSScanRequest(BaseModel):
    document_id: UUID
    job_description: str
    output_language: str = "en"

    @field_validator("job_description")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Job description is required")
        if len(v) > 5000:
            raise ValueError("Job description must be under 5000 characters")
        return v

    @field_validator("output_language")
    @classmethod
    def valid_lang(cls, v: str) -> str:
        return _validate_output_language(v)


class FollowupEmailRequest(BaseModel):
    company_name: str
    job_title: str
    days_since_applied: int = 7
    notes: str | None = None
    output_language: str = "en"

    @field_validator("company_name", "job_title")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Field cannot be empty")
        if len(v) > 255:
            raise ValueError("Field must be under 255 characters")
        return v

    @field_validator("days_since_applied")
    @classmethod
    def valid_days(cls, v: int) -> int:
        if not (0 <= v <= 365):
            raise ValueError("days_since_applied must be between 0 and 365")
        return v

    @field_validator("output_language")
    @classmethod
    def valid_lang(cls, v: str) -> str:
        return _validate_output_language(v)


class OfferItem(BaseModel):
    name: str
    salary: str | None = None
    location: str | None = None
    remote: str | None = None
    company_size: str | None = None
    role_level: str | None = None
    equity: str | None = None
    benefits: str | None = None
    notes: str | None = None


class OfferCompareRequest(BaseModel):
    offers: list[OfferItem]
    priorities: list[str] = []
    output_language: str = "en"

    @field_validator("offers")
    @classmethod
    def min_offers(cls, v: list) -> list:
        if len(v) < 2:
            raise ValueError("Provide at least 2 offers to compare")
        if len(v) > 5:
            raise ValueError("Maximum 5 offers")
        return v

    @field_validator("output_language")
    @classmethod
    def valid_lang(cls, v: str) -> str:
        return _validate_output_language(v)


class LinkedInOptimizeRequest(BaseModel):
    linkedin_text: str
    target_role: str | None = None
    output_language: str = "en"

    @field_validator("linkedin_text")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("LinkedIn profile text is required")
        if len(v) > 10000:
            raise ValueError("LinkedIn text must be under 10000 characters")
        return v

    @field_validator("output_language")
    @classmethod
    def valid_lang(cls, v: str) -> str:
        return _validate_output_language(v)


class AnalysisOut(BaseModel):
    id: UUID
    analysis_type: AnalysisType
    document_id: UUID | None
    result: dict
    model_used: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ── CV Builder ─────────────────────────────────────────────────────────────────

class CVExperience(BaseModel):
    company: str
    position: str
    start_date: str
    end_date: str | None = None
    location: str | None = None
    description: str = ""
    bullets: list[str] = []


class CVEducation(BaseModel):
    institution: str
    degree: str
    field: str | None = None
    start_date: str
    end_date: str | None = None
    gpa: str | None = None
    location: str | None = None


class CVProject(BaseModel):
    name: str
    description: str
    technologies: list[str] = []
    url: str | None = None


class CVCertification(BaseModel):
    name: str
    issuer: str
    date: str | None = None


class CVLanguageItem(BaseModel):
    language: str
    level: str = ""


class CVBuilderData(BaseModel):
    full_name: str
    email: str
    phone: str | None = None
    location: str | None = None
    linkedin: str | None = None
    github: str | None = None
    website: str | None = None
    summary: str | None = None
    experience: list[CVExperience] = []
    education: list[CVEducation] = []
    skills: list[str] = []
    languages: list[CVLanguageItem] = []
    projects: list[CVProject] = []
    certifications: list[CVCertification] = []


class CVOptimizeRequest(BaseModel):
    data: CVBuilderData
    target_job: str | None = None
    output_language: str = "en"

    @field_validator("output_language")
    @classmethod
    def valid_lang(cls, v: str) -> str:
        return _validate_output_language(v)


class CVExportRequest(BaseModel):
    data: CVBuilderData
    template: str = "modern"
    output_format: str = "docx"

    @field_validator("template")
    @classmethod
    def valid_template(cls, v: str) -> str:
        if v not in {"modern", "classic", "minimal", "executive", "tech"}:
            raise ValueError("template must be one of: modern, classic, minimal, executive, tech")
        return v

    @field_validator("output_format")
    @classmethod
    def valid_format(cls, v: str) -> str:
        if v not in {"docx", "pdf"}:
            raise ValueError("output_format must be docx or pdf")
        return v


class SavedCVCreate(BaseModel):
    name: str = "Untitled CV"
    data: CVBuilderData

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Name cannot be empty")
        if len(v) > 200:
            raise ValueError("Name must be under 200 characters")
        return v


class SavedCVUpdate(BaseModel):
    name: str | None = None
    data: CVBuilderData | None = None


class SavedCVOut(BaseModel):
    id: UUID
    name: str
    data: dict[str, Any]
    share_token: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
