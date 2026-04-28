from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.analysis import Analysis, AnalysisType
from app.models.document import Document
from app.models.user import User
from app.schemas.analysis import (
    AnalysisOut,
    AnswerEvalRequest,
    CVAnalysisRequest,
    CVJobMatchRequest,
    CoverLetterRequest,
    InterviewPrepRequest,
)
from app.services import ai_service
from app.services.file_service import extract_text_from_file

router = APIRouter()
limiter = Limiter(key_func=get_remote_address)

# AI calls are expensive — tighter rate limits
AI_RATE_LIMIT = "5/minute"


def _get_owned_document(document_id: UUID, user_id, db: Session) -> Document:
    """Fetch document and enforce ownership. Raises 404 if not found or not owned."""
    doc = db.query(Document).filter(
        Document.id == document_id,
        Document.owner_id == user_id,
    ).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return doc


def _check_parse_error(result: dict) -> None:
    """Raise 502 if the AI returned a response we couldn't parse into valid JSON."""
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
    result = dict(result)  # defensive copy — don't mutate caller's dict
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
    """Raise 422 if the extracted document text is empty."""
    if not cv_text.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Could not extract readable text from '{filename}'. "
                   "Ensure the file is not password-protected or image-only.",
        )


@router.post("/cv", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
@limiter.limit(AI_RATE_LIMIT)
def analyze_cv(
    request: Request,
    body: CVAnalysisRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = _get_owned_document(body.document_id, current_user.id, db)
    cv_text = extract_text_from_file(doc.document_type, doc.stored_filename)
    _require_text(cv_text, doc.filename)

    result = ai_service.analyze_cv(cv_text, body.job_description)
    _check_parse_error(result)
    return _save_analysis(
        db, current_user.id, doc.id, AnalysisType.CV_ANALYSIS, result, body.job_description
    )


@router.post("/cover-letter", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
@limiter.limit(AI_RATE_LIMIT)
def generate_cover_letter(
    request: Request,
    body: CoverLetterRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = _get_owned_document(body.document_id, current_user.id, db)
    cv_text = extract_text_from_file(doc.document_type, doc.stored_filename)
    _require_text(cv_text, doc.filename)

    result = ai_service.generate_cover_letter(cv_text, body.job_description, body.tone)
    _check_parse_error(result)
    return _save_analysis(
        db, current_user.id, doc.id, AnalysisType.COVER_LETTER, result, body.job_description
    )


@router.post("/interview-prep", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
@limiter.limit(AI_RATE_LIMIT)
def interview_prep(
    request: Request,
    body: InterviewPrepRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = _get_owned_document(body.document_id, current_user.id, db)
    cv_text = extract_text_from_file(doc.document_type, doc.stored_filename)
    _require_text(cv_text, doc.filename)

    result = ai_service.prepare_interview(cv_text, body.job_description, body.num_questions)
    _check_parse_error(result)
    return _save_analysis(
        db, current_user.id, doc.id, AnalysisType.INTERVIEW_PREP, result, body.job_description
    )


@router.post("/match", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
@limiter.limit(AI_RATE_LIMIT)
def cv_job_match(
    request: Request,
    body: CVJobMatchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = _get_owned_document(body.document_id, current_user.id, db)
    cv_text = extract_text_from_file(doc.document_type, doc.stored_filename)
    _require_text(cv_text, doc.filename)

    result = ai_service.match_cv_to_job(cv_text, body.job_description)
    _check_parse_error(result)
    return _save_analysis(
        db, current_user.id, doc.id, AnalysisType.CV_JOB_MATCH, result, body.job_description
    )


@router.post("/evaluate-answer")
@limiter.limit(AI_RATE_LIMIT)
def evaluate_answer(
    request: Request,
    body: AnswerEvalRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Evaluate a candidate's answer to an interview question. Stateless — not persisted."""
    context = ""
    if body.document_id:
        doc = _get_owned_document(body.document_id, current_user.id, db)
        context = extract_text_from_file(doc.document_type, doc.stored_filename)

    result = ai_service.evaluate_interview_answer(body.question, body.answer, context)
    _check_parse_error(result)
    result = dict(result)
    result.pop("_model", None)
    return result


@router.get("/", response_model=list[AnalysisOut])
def list_analyses(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    analysis_type: AnalysisType | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Analysis).filter(Analysis.user_id == current_user.id)
    if analysis_type is not None:
        q = q.filter(Analysis.analysis_type == analysis_type.value)
    return q.order_by(Analysis.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/count")
def count_analyses(
    analysis_type: AnalysisType | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from sqlalchemy import func as sqlfunc
    q = db.query(sqlfunc.count(Analysis.id)).filter(Analysis.user_id == current_user.id)
    if analysis_type is not None:
        q = q.filter(Analysis.analysis_type == analysis_type.value)
    return {"count": q.scalar() or 0}


@router.get("/{analysis_id}", response_model=AnalysisOut)
def get_analysis(
    analysis_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    analysis = db.query(Analysis).filter(
        Analysis.id == analysis_id,
        Analysis.user_id == current_user.id,
    ).first()
    if not analysis:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")
    return analysis
