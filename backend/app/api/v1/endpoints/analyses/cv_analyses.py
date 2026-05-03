from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.rate_limit import limiter
from app.models.analysis import AnalysisType
from app.models.user import User
from app.schemas.analysis import (
    AnalysisOut,
    ATSScanRequest,
    ColdEmailRequest,
    CoverLetterRequest,
    CVAnalysisRequest,
    CVJobMatchRequest,
    FollowupEmailRequest,
    InterviewPrepRequest,
    LinkedInOptimizeRequest,
    OfferCompareRequest,
)
from app.services import ai_service
from app.services.file_service import extract_text_from_file

from ._common import AI_RATE_LIMIT, _check_parse_error, _get_owned_document, _require_text, _save_analysis

router = APIRouter()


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
    result = ai_service.analyze_cv(cv_text, body.job_description, body.output_language)
    _check_parse_error(result)
    return _save_analysis(db, current_user.id, doc.id, AnalysisType.CV_ANALYSIS, result, body.job_description)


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
    result = ai_service.generate_cover_letter(cv_text, body.job_description, body.tone, body.output_language)
    _check_parse_error(result)
    return _save_analysis(db, current_user.id, doc.id, AnalysisType.COVER_LETTER, result, body.job_description)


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
    result = ai_service.prepare_interview(cv_text, body.job_description, body.num_questions, body.output_language)
    _check_parse_error(result)
    return _save_analysis(db, current_user.id, doc.id, AnalysisType.INTERVIEW_PREP, result, body.job_description)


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
    result = ai_service.match_cv_to_job(cv_text, body.job_description, body.output_language)
    _check_parse_error(result)
    return _save_analysis(db, current_user.id, doc.id, AnalysisType.CV_JOB_MATCH, result, body.job_description)


@router.post("/cold-email", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
@limiter.limit(AI_RATE_LIMIT)
def generate_cold_email(
    request: Request,
    body: ColdEmailRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = _get_owned_document(body.document_id, current_user.id, db)
    cv_text = extract_text_from_file(doc.document_type, doc.stored_filename)
    _require_text(cv_text, doc.filename)
    result = ai_service.generate_cold_email(cv_text, body.job_description, body.output_language)
    _check_parse_error(result)
    return _save_analysis(db, current_user.id, doc.id, AnalysisType.COLD_EMAIL, result, body.job_description)


@router.post("/ats-scan", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
@limiter.limit(AI_RATE_LIMIT)
def ats_scan(
    request: Request,
    body: ATSScanRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = _get_owned_document(body.document_id, current_user.id, db)
    cv_text = extract_text_from_file(doc.document_type, doc.stored_filename)
    _require_text(cv_text, doc.filename)
    result = ai_service.ats_scan(cv_text, body.job_description, body.output_language)
    _check_parse_error(result)
    return _save_analysis(db, current_user.id, doc.id, AnalysisType.ATS_SCAN, result, body.job_description)


@router.post("/followup-email", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
@limiter.limit(AI_RATE_LIMIT)
def followup_email(
    request: Request,
    body: FollowupEmailRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = ai_service.generate_followup_email(
        body.company_name,
        body.job_title,
        body.days_since_applied,
        body.notes,
        body.output_language,
    )
    _check_parse_error(result)
    return _save_analysis(db, current_user.id, None, AnalysisType.FOLLOWUP_EMAIL, result, None)


@router.post("/compare-offers", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
@limiter.limit(AI_RATE_LIMIT)
def compare_offers(
    request: Request,
    body: OfferCompareRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    offers_data = [o.model_dump(exclude_none=True) for o in body.offers]
    result = ai_service.compare_offers(offers_data, body.priorities, body.output_language)
    _check_parse_error(result)
    return _save_analysis(db, current_user.id, None, AnalysisType.OFFER_COMPARISON, result, None)


@router.post("/linkedin-optimize", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
@limiter.limit(AI_RATE_LIMIT)
def linkedin_optimize(
    request: Request,
    body: LinkedInOptimizeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = ai_service.optimize_linkedin(body.linkedin_text, body.target_role, body.output_language)
    _check_parse_error(result)
    return _save_analysis(db, current_user.id, None, AnalysisType.LINKEDIN_OPTIMIZE, result, body.target_role)
