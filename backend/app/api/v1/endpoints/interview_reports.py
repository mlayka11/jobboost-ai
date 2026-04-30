from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.interview_report import InterviewReport
from app.models.user import User
from app.schemas.interview_report import InterviewReportCreate, InterviewReportOut, InterviewReportPublicOut

router = APIRouter()


def _to_out(report: InterviewReport, current_user_id) -> InterviewReportOut:
    return InterviewReportOut(
        id=report.id,
        company_name=report.company_name,
        job_title=report.job_title,
        questions=report.questions,
        difficulty=report.difficulty,
        outcome=report.outcome,
        interview_date=report.interview_date,
        is_anonymous=report.is_anonymous,
        submitted_by=None if report.is_anonymous else (report.user.full_name if report.user else None),
        created_at=report.created_at,
        is_own=report.user_id == current_user_id,
    )


@router.get("/public", response_model=list[InterviewReportPublicOut])
def public_reports(
    company: str = Query("", description="Company name (partial match)"),
    job: str = Query("", description="Job title (partial match)"),
    difficulty: str = Query("", description="Filter by difficulty"),
    outcome: str = Query("", description="Filter by outcome"),
    skip: int = Query(0, ge=0),
    limit: int = Query(30, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Public feed of interview reports — no authentication required."""
    q = db.query(InterviewReport).join(InterviewReport.user)
    if company.strip():
        q = q.filter(InterviewReport.company_name.ilike(f"%{company.strip()}%"))
    if job.strip():
        q = q.filter(InterviewReport.job_title.ilike(f"%{job.strip()}%"))
    if difficulty.strip():
        q = q.filter(InterviewReport.difficulty == difficulty.strip())
    if outcome.strip():
        q = q.filter(InterviewReport.outcome == outcome.strip())

    reports = q.order_by(InterviewReport.created_at.desc()).offset(skip).limit(limit).all()
    return [
        InterviewReportPublicOut(
            id=r.id,
            company_name=r.company_name,
            job_title=r.job_title,
            questions=r.questions,
            difficulty=r.difficulty,
            outcome=r.outcome,
            interview_date=r.interview_date,
            submitted_by=None if r.is_anonymous else (r.user.full_name if r.user else None),
            created_at=r.created_at,
        )
        for r in reports
    ]


@router.get("/", response_model=list[InterviewReportOut])
def search_reports(
    company: str = Query("", description="Company name (partial match)"),
    job: str = Query("", description="Job title (partial match)"),
    skip: int = Query(0, ge=0),
    limit: int = Query(30, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(InterviewReport).join(InterviewReport.user)
    if company.strip():
        q = q.filter(InterviewReport.company_name.ilike(f"%{company.strip()}%"))
    if job.strip():
        q = q.filter(InterviewReport.job_title.ilike(f"%{job.strip()}%"))
    reports = q.order_by(InterviewReport.created_at.desc()).offset(skip).limit(limit).all()
    return [_to_out(r, current_user.id) for r in reports]


@router.post("/", response_model=InterviewReportOut, status_code=status.HTTP_201_CREATED)
def create_report(
    body: InterviewReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = InterviewReport(
        user_id=current_user.id,
        company_name=body.company_name,
        job_title=body.job_title,
        questions=body.questions,
        difficulty=body.difficulty,
        outcome=body.outcome,
        interview_date=body.interview_date,
        is_anonymous=body.is_anonymous,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return _to_out(report, current_user.id)


@router.delete("/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_report(
    report_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = db.query(InterviewReport).filter(
        InterviewReport.id == report_id,
        InterviewReport.user_id == current_user.id,
    ).first()
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    db.delete(report)
    db.commit()
