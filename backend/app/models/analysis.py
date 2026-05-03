import uuid
from datetime import datetime, timezone
from enum import Enum as PyEnum

from sqlalchemy import Column, DateTime, ForeignKey, String, Text, Enum, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class AnalysisType(str, PyEnum):
    CV_ANALYSIS = "cv_analysis"
    COVER_LETTER = "cover_letter"
    INTERVIEW_PREP = "interview_prep"
    CV_JOB_MATCH = "cv_job_match"
    JOB_EXTRACTION = "job_extraction"
    ATS_SCAN = "ats_scan"
    COLD_EMAIL = "cold_email"
    FOLLOWUP_EMAIL = "followup_email"
    OFFER_COMPARISON = "offer_comparison"
    LINKEDIN_OPTIMIZE = "linkedin_optimize"


class Analysis(Base):
    __tablename__ = "analyses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    document_id = Column(UUID(as_uuid=True), ForeignKey("documents.id", ondelete="SET NULL"), nullable=True)
    analysis_type = Column(Enum(AnalysisType, values_callable=lambda x: [e.value for e in x]), nullable=False)
    job_description = Column(Text, nullable=True)   # optional: provided by user for context
    result = Column(JSON, nullable=False)            # structured AI response stored as JSON
    model_used = Column(String(100), nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    user = relationship("User", back_populates="analyses")
    document = relationship("Document", back_populates="analyses")
