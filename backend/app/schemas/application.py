from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, field_validator

from app.models.application import ApplicationStatus


class ApplicationCreate(BaseModel):
    company_name: str
    job_title: str
    job_url: str | None = None
    status: ApplicationStatus = ApplicationStatus.SAVED
    notes: str | None = None
    applied_at: datetime | None = None
    follow_up_date: datetime | None = None

    @field_validator("company_name", "job_title")
    @classmethod
    def not_empty(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Field cannot be empty")
        return v

    @field_validator("applied_at", "follow_up_date", mode="before")
    @classmethod
    def coerce_empty_date(cls, v: object) -> object:
        if v == "" or v == "null":
            return None
        return v

    @field_validator("job_url", "notes", mode="before")
    @classmethod
    def coerce_empty_string(cls, v: object) -> object:
        if v == "":
            return None
        return v


class ApplicationUpdate(BaseModel):
    company_name: str | None = None
    job_title: str | None = None
    job_url: str | None = None
    status: ApplicationStatus | None = None
    notes: str | None = None
    applied_at: datetime | None = None
    follow_up_date: datetime | None = None

    @field_validator("company_name", "job_title")
    @classmethod
    def not_empty_if_provided(cls, v: str | None) -> str | None:
        if v is not None:
            v = v.strip()
            if not v:
                raise ValueError("Field cannot be empty")
        return v

    @field_validator("applied_at", "follow_up_date", mode="before")
    @classmethod
    def coerce_empty_date(cls, v: object) -> object:
        if v == "" or v == "null":
            return None
        return v

    @field_validator("job_url", "notes", mode="before")
    @classmethod
    def coerce_empty_string(cls, v: object) -> object:
        if v == "":
            return None
        return v


class ApplicationOut(BaseModel):
    id: UUID
    user_id: UUID
    company_name: str
    job_title: str
    job_url: str | None = None
    status: ApplicationStatus
    notes: str | None = None
    applied_at: datetime | None = None
    follow_up_date: datetime | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
