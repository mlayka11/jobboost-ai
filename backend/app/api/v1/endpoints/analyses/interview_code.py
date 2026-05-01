import httpx
from bs4 import BeautifulSoup
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.rate_limit import limiter
from app.models.analysis import Analysis, AnalysisType
from app.models.user import User
from app.schemas.analysis import (
    AnswerEvalRequest,
    CodeEvalRequest,
    CodingChallengeRequest,
    ExtractJobRequest,
    RunCodeRequest,
    TopicInterviewRequest,
)
from app.services import ai_service
from app.services.code_service import run_code
from app.services.file_service import extract_text_from_file

from ._common import AI_RATE_LIMIT, _check_parse_error, _get_owned_document

router = APIRouter()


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
    return run_code(body.code, body.language, body.stdin)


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
    context = ""
    if body.document_id:
        doc = _get_owned_document(body.document_id, current_user.id, db)
        context = extract_text_from_file(doc.document_type, doc.stored_filename)
    result = ai_service.evaluate_interview_answer(body.question, body.answer, context, body.output_language)
    _check_parse_error(result)
    result = dict(result)
    result.pop("_model", None)
    return result


@router.post("/extract-job", status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
def extract_job_description(
    request: Request,
    body: ExtractJobRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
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
    _check_parse_error(result)
    model_used = result.pop("_model", "unknown")
    analysis = Analysis(
        user_id=current_user.id,
        document_id=None,
        analysis_type=AnalysisType.JOB_EXTRACTION,
        job_description=body.url,
        result=dict(result),
        model_used=model_used,
    )
    db.add(analysis)
    db.commit()
    return result
