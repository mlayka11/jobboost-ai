import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.security import hash_password, verify_password
from app.models.analysis import Analysis, AnalysisType
from app.models.application import Application, ApplicationStatus
from app.models.document import Document
from app.models.user import User
from app.schemas.user import CareerRecommendation, ChangePasswordRequest, UserOut, UserStats, UserUpdate
from app.services.file_service import delete_file

logger = logging.getLogger(__name__)

router = APIRouter()


def _aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def _days_until(dt: datetime | None, now: datetime) -> int | None:
    aware = _aware(dt)
    if aware is None:
        return None
    start = aware.replace(hour=0, minute=0, second=0, microsecond=0)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    return (start - today).days


@router.get("/me", response_model=UserOut)
def get_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/me", response_model=UserOut)
def update_profile(
    body: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.full_name is not None:
        current_user.full_name = body.full_name.strip()
    if body.job_title is not None:
        current_user.job_title = body.job_title.strip()
    if body.bio is not None:
        current_user.bio = body.bio.strip()

    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/me/change-password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(
    body: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(body.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )
    current_user.hashed_password = hash_password(body.new_password)
    current_user.refresh_token_hash = None  # invalidate all active sessions
    db.commit()


@router.get("/me/stats", response_model=UserStats)
def get_user_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    uid = current_user.id

    total_docs = db.query(func.count(Document.id)).filter(Document.owner_id == uid).scalar() or 0
    total_analyses = db.query(func.count(Analysis.id)).filter(Analysis.user_id == uid).scalar() or 0
    total_apps = db.query(func.count(Application.id)).filter(Application.user_id == uid).scalar() or 0

    analyses_by_type = {}
    for at in AnalysisType:
        count = (
            db.query(func.count(Analysis.id))
            .filter(Analysis.user_id == uid, Analysis.analysis_type == at)
            .scalar()
        ) or 0
        analyses_by_type[at.value] = count

    applications_by_status = {}
    for st in ApplicationStatus:
        count = (
            db.query(func.count(Application.id))
            .filter(Application.user_id == uid, Application.status == st)
            .scalar()
        ) or 0
        applications_by_status[st.value] = count

    cv_analyses = (
        db.query(Analysis)
        .filter(Analysis.user_id == uid, Analysis.analysis_type == AnalysisType.CV_ANALYSIS)
        .all()
    )
    cv_scores = [
        a.result["overall_score"]
        for a in cv_analyses
        if isinstance(a.result, dict) and isinstance(a.result.get("overall_score"), (int, float))
    ]
    avg_cv_score = round(sum(cv_scores) / len(cv_scores), 1) if cv_scores else None

    return UserStats(
        total_documents=total_docs,
        total_analyses=total_analyses,
        total_applications=total_apps,
        analyses_by_type=analyses_by_type,
        applications_by_status=applications_by_status,
        avg_cv_score=avg_cv_score,
    )


@router.get("/me/recommendations", response_model=list[CareerRecommendation])
def get_career_recommendations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Rank the next best actions from a user's live career workspace."""
    uid = current_user.id
    now = datetime.now(timezone.utc)
    recommendations: list[CareerRecommendation] = []

    docs_count = db.query(func.count(Document.id)).filter(Document.owner_id == uid).scalar() or 0
    apps = db.query(Application).filter(Application.user_id == uid).all()
    cv_analyses = (
        db.query(Analysis)
        .filter(Analysis.user_id == uid, Analysis.analysis_type == AnalysisType.CV_ANALYSIS)
        .order_by(Analysis.created_at.desc())
        .limit(5)
        .all()
    )

    def add(
        rec_id: str,
        title: str,
        detail: str,
        priority: int,
        route: str,
        category: str,
        accent: str,
    ) -> None:
        recommendations.append(
            CareerRecommendation(
                id=rec_id,
                title=title,
                detail=detail,
                priority=priority,
                route=route,
                category=category,
                accent=accent,
            )
        )

    if docs_count == 0:
        add(
            "upload-cv",
            "Upload your first CV",
            "The platform can rank, tailor, and compare once it has a source document.",
            100,
            "/documents",
            "foundation",
            "#60a5fa",
        )

    followups = [
        (app, _days_until(app.follow_up_date, now))
        for app in apps
        if app.follow_up_date and app.status not in (ApplicationStatus.REJECTED, ApplicationStatus.WITHDRAWN)
    ]
    due_followups = sorted(
        [(app, days) for app, days in followups if days is not None and days <= 3],
        key=lambda item: item[1],
    )
    if due_followups:
        app, days = due_followups[0]
        due = "today" if days == 0 else "now" if days < 0 else f"in {days} days"
        add(
            f"follow-up-{app.id}",
            f"Follow up with {app.company_name}",
            f"{app.job_title} needs a touchpoint {due}.",
            96,
            "/applications",
            "pipeline",
            "#fbbf24",
        )

    interviews = [
        app for app in apps
        if app.status in (ApplicationStatus.PHONE_SCREEN, ApplicationStatus.INTERVIEW)
    ]
    if interviews:
        add(
            "prep-interviews",
            "Prepare active interviews",
            f"{len(interviews)} role{'s' if len(interviews) != 1 else ''} need focused technical and behavioral rehearsal.",
            88,
            "/interview-sim",
            "interview",
            "#34d399",
        )

    stale_apps = []
    for app in apps:
        updated_at = _aware(app.updated_at)
        if (
            updated_at
            and app.status == ApplicationStatus.APPLIED
            and now - updated_at > timedelta(days=7)
        ):
            stale_apps.append(app)
    if stale_apps:
        add(
            "stale-applications",
            "Revive quiet applications",
            f"{len(stale_apps)} applied role{'s' if len(stale_apps) != 1 else ''} have been quiet for more than a week.",
            82,
            "/applications",
            "pipeline",
            "#38bdf8",
        )

    latest_score = None
    for analysis in cv_analyses:
        if isinstance(analysis.result, dict) and isinstance(analysis.result.get("overall_score"), (int, float)):
            latest_score = round(float(analysis.result["overall_score"]))
            break
    if docs_count > 0 and latest_score is None:
        add(
            "run-first-analysis",
            "Run a baseline CV analysis",
            "Create a score history before applying so every improvement is measurable.",
            78,
            "/analyse",
            "signal",
            "#a78bfa",
        )
    elif latest_score is not None and latest_score < 75:
        add(
            "improve-cv-score",
            "Raise CV match quality",
            f"Your latest CV score is {latest_score}/100. Target one job post and repair the gaps.",
            84,
            "/analyse",
            "signal",
            "#a78bfa",
        )

    active_apps = [
        app for app in apps
        if app.status in (
            ApplicationStatus.APPLIED,
            ApplicationStatus.PHONE_SCREEN,
            ApplicationStatus.INTERVIEW,
            ApplicationStatus.OFFER,
        )
    ]
    if active_apps:
        add(
            "review-pipeline",
            "Review pipeline risk",
            f"{len(active_apps)} active application{'s' if len(active_apps) != 1 else ''} are still moving.",
            64,
            "/analytics",
            "insight",
            "#22d3ee",
        )
    else:
        add(
            "create-pipeline",
            "Build your first pipeline",
            "Track roles as soon as they look interesting so follow-ups and prep become automatic.",
            70,
            "/applications",
            "foundation",
            "#fbbf24",
        )

    return sorted(recommendations, key=lambda r: r.priority, reverse=True)[:6]


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Delete all files from disk before removing DB records (cascade handles DB rows)
    docs = db.query(Document).filter(Document.owner_id == current_user.id).all()
    for doc in docs:
        try:
            delete_file(doc.document_type, doc.stored_filename)
        except Exception as e:
            logger.warning("Could not delete file %s: %s", doc.stored_filename, e)

    db.delete(current_user)
    db.commit()
