import logging
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.analysis import Analysis, AnalysisType
from app.models.document import Document

logger = logging.getLogger(__name__)

AI_RATE_LIMIT = "5/minute"


def _get_owned_document(document_id: UUID, user_id, db: Session) -> Document:
    doc = db.query(Document).filter(
        Document.id == document_id,
        Document.owner_id == user_id,
    ).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return doc


def _check_parse_error(result: dict) -> None:
    if "parse_error" in result:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI service returned an unexpected response format. Please try again.",
        )


def _save_analysis(
    db: Session,
    user_id,
    document_id,
    analysis_type: AnalysisType,
    result: dict,
    job_description: str | None = None,
) -> Analysis:
    result = dict(result)
    model_used = result.pop("_model", "unknown")
    analysis = Analysis(
        user_id=user_id,
        document_id=document_id,
        analysis_type=analysis_type,
        job_description=job_description,
        result=result,
        model_used=model_used,
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    return analysis


def _require_text(cv_text: str, filename: str) -> None:
    if not cv_text.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Could not extract readable text from '{filename}'. "
                   "Ensure the file is not password-protected or image-only.",
        )
