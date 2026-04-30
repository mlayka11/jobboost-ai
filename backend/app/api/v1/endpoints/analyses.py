import logging
from collections import Counter
from uuid import UUID

import httpx
from bs4 import BeautifulSoup
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import Response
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
    CodeEvalRequest,
    CodingChallengeRequest,
    ColdEmailRequest,
    CoverLetterRequest,
    ExtractJobRequest,
    InterviewPrepRequest,
    RunCodeRequest,
    TopicInterviewRequest,
)
from app.services import ai_service
from app.services.code_service import run_code
from app.services.file_service import extract_text_from_file

logger = logging.getLogger(__name__)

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

    result = ai_service.analyze_cv(cv_text, body.job_description, body.output_language)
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

    result = ai_service.generate_cover_letter(cv_text, body.job_description, body.tone, body.output_language)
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

    result = ai_service.prepare_interview(cv_text, body.job_description, body.num_questions, body.output_language)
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

    result = ai_service.match_cv_to_job(cv_text, body.job_description, body.output_language)
    _check_parse_error(result)
    return _save_analysis(
        db, current_user.id, doc.id, AnalysisType.CV_JOB_MATCH, result, body.job_description
    )


@router.post("/technical-interview", status_code=status.HTTP_201_CREATED)
@limiter.limit(AI_RATE_LIMIT)
def technical_interview_by_topic(
    request: Request,
    body: TopicInterviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = ai_service.prepare_topic_interview(body.topic, body.context, body.num_questions, body.output_language)
    _check_parse_error(result)
    analysis = Analysis(
        user_id=current_user.id,
        document_id=None,
        analysis_type=AnalysisType.INTERVIEW_PREP,
        job_description=body.context,
        result={k: v for k, v in result.items() if k != "_model"},
        model_used=result.get("_model", "unknown"),
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    return analysis


@router.post("/coding-challenge", status_code=status.HTTP_201_CREATED)
@limiter.limit(AI_RATE_LIMIT)
def generate_coding_challenge(
    request: Request,
    body: CodingChallengeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = ai_service.generate_coding_challenge(body.topic, body.difficulty)
    _check_parse_error(result)
    analysis = Analysis(
        user_id=current_user.id,
        document_id=None,
        analysis_type=AnalysisType.INTERVIEW_PREP,
        job_description=body.topic,
        result={k: v for k, v in result.items() if k != "_model"},
        model_used=result.get("_model", "unknown"),
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    return analysis


@router.post("/run-code")
@limiter.limit("10/minute")
def execute_code(
    request: Request,
    body: RunCodeRequest,
    current_user: User = Depends(get_current_user),
):
    result = run_code(body.code, body.language, body.stdin)
    return result


@router.post("/evaluate-code")
@limiter.limit(AI_RATE_LIMIT)
def evaluate_code(
    request: Request,
    body: CodeEvalRequest,
    current_user: User = Depends(get_current_user),
):
    result = ai_service.evaluate_code_solution(
        body.problem_title,
        body.problem_description,
        body.code,
        body.language,
        body.execution_result,
    )
    _check_parse_error(result)
    result = dict(result)
    result.pop("_model", None)
    return result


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

    result = ai_service.evaluate_interview_answer(body.question, body.answer, context, body.output_language)
    _check_parse_error(result)
    result = dict(result)
    result.pop("_model", None)
    return result


@router.post("/extract-job")
@limiter.limit("10/minute")
def extract_job_description(
    request: Request,
    body: ExtractJobRequest,
    current_user: User = Depends(get_current_user),
):
    """Scrape a job posting URL and use AI to extract a clean job description."""
    _BLOCKED = ("localhost", "127.0.0.1", "0.0.0.0", "169.254.", "10.", "192.168.", "172.")
    host = body.url.split("/")[2].split(":")[0].lower()
    if any(host.startswith(b) or host == b.rstrip(".") for b in _BLOCKED):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="URL not allowed")

    try:
        resp = httpx.get(
            body.url,
            timeout=10.0,
            follow_redirects=True,
            headers={"User-Agent": "Mozilla/5.0 (compatible; JobBoostBot/1.0)"},
        )
        resp.raise_for_status()
    except httpx.TimeoutException:
        raise HTTPException(status_code=status.HTTP_408_REQUEST_TIMEOUT, detail="Request timed out fetching the URL")
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Failed to fetch URL: HTTP {e.response.status_code}")
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Could not fetch the provided URL")

    soup = BeautifulSoup(resp.text, "lxml")
    for tag in soup(["script", "style", "nav", "header", "footer", "aside", "form", "iframe"]):
        tag.decompose()
    raw_text = soup.get_text(separator="\n", strip=True)

    result = ai_service.extract_job_from_text(raw_text)
    result.pop("_model", None)
    return result


@router.post("/cold-email")
@limiter.limit(AI_RATE_LIMIT)
def generate_cold_email(
    request: Request,
    body: ColdEmailRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate a personalized cold email for a job application (stateless — not persisted)."""
    doc = _get_owned_document(body.document_id, current_user.id, db)
    cv_text = extract_text_from_file(doc.document_type, doc.stored_filename)
    _require_text(cv_text, doc.filename)

    result = ai_service.generate_cold_email(cv_text, body.job_description, body.output_language)
    _check_parse_error(result)
    result = dict(result)
    result.pop("_model", None)
    return result


@router.get("/skill-gaps")
def get_skill_gaps(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Aggregate missing skills across all CV job match analyses for the current user."""
    analyses = db.query(Analysis).filter(
        Analysis.user_id == current_user.id,
        Analysis.analysis_type == AnalysisType.CV_JOB_MATCH,
    ).all()

    skill_counter: Counter = Counter()
    for analysis in analyses:
        missing = analysis.result.get("missing_skills", [])
        if isinstance(missing, list):
            for skill in missing:
                if isinstance(skill, str) and skill.strip():
                    skill_counter[skill.strip()] += 1

    gaps = [
        {"skill": skill, "frequency": count, "percentage": round(count / len(analyses) * 100) if analyses else 0}
        for skill, count in skill_counter.most_common(30)
    ]
    return {"gaps": gaps, "total_analyses": len(analyses)}


@router.get("/cv-score-history")
def cv_score_history(
    limit: int = Query(30, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return CV analysis scores ordered chronologically for chart rendering."""
    analyses = (
        db.query(Analysis)
        .filter(
            Analysis.user_id == current_user.id,
            Analysis.analysis_type == AnalysisType.CV_ANALYSIS,
        )
        .order_by(Analysis.created_at.asc())
        .limit(limit)
        .all()
    )

    points = []
    for a in analyses:
        score = a.result.get("overall_score")
        if isinstance(score, (int, float)):
            points.append({
                "date": a.created_at.isoformat(),
                "score": int(score),
                "analysis_id": str(a.id),
            })
    return {"history": points}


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


@router.get("/{analysis_id}/export/latex")
def export_cover_letter_latex(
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
    if analysis.analysis_type != AnalysisType.COVER_LETTER:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only cover letter analyses can be exported as LaTeX")

    cover_letter: str = analysis.result.get("cover_letter", "")
    if not cover_letter:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="No cover letter content found")

    author = current_user.full_name or current_user.email
    tex = _build_latex(cover_letter, author)
    filename = f"cover_letter_{analysis_id}.tex"
    return Response(
        content=tex.encode("utf-8"),
        media_type="application/x-latex",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def _build_latex(cover_letter: str, author: str) -> str:
    def escape(text: str) -> str:
        replacements = {
            "&": r"\&", "%": r"\%", "$": r"\$", "#": r"\#",
            "_": r"\_", "{": r"\{", "}": r"\}", "~": r"\textasciitilde{}",
            "^": r"\textasciicircum{}",
        }
        for char, repl in replacements.items():
            text = text.replace(char, repl)
        return text

    body = escape(cover_letter)
    # Preserve paragraph breaks
    body = body.replace("\n\n", "\n\n\\medskip\n\n")

    return rf"""\documentclass[12pt,a4paper]{{letter}}
\usepackage[utf8]{{inputenc}}
\usepackage[T1]{{fontenc}}
\usepackage[margin=2.5cm]{{geometry}}
\usepackage{{microtype}}
\usepackage{{parskip}}

\signature{{{escape(author)}}}

\begin{{document}}

\begin{{letter}}{{}}

\opening{{}}

{body}

\closing{{Cordialement,}}

\end{{letter}}
\end{{document}}
"""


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
