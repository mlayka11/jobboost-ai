from collections import Counter
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.application import Application, ApplicationStatus
from app.models.user import User
from app.schemas.application import ApplicationAnalytics, ApplicationCreate, ApplicationOut, ApplicationUpdate

router = APIRouter()


def _get_owned(application_id: UUID, user_id, db: Session) -> Application:
    app = db.query(Application).filter(
        Application.id == application_id,
        Application.user_id == user_id,
    ).first()
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    return app


@router.get("/analytics", response_model=ApplicationAnalytics)
def get_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    apps = db.query(Application).filter(Application.user_id == current_user.id).all()
    total = len(apps)

    by_status: dict[str, int] = {s.value: 0 for s in ApplicationStatus}
    for app in apps:
        by_status[app.status.value] = by_status.get(app.status.value, 0) + 1

    responded = sum(
        1 for a in apps
        if a.status not in (ApplicationStatus.SAVED, ApplicationStatus.APPLIED)
    )
    applied_count = sum(1 for a in apps if a.status != ApplicationStatus.SAVED)
    response_rate = round((responded / applied_count * 100) if applied_count else 0, 1)

    days_to_response: list[float] = []
    for a in apps:
        if a.applied_at and a.status not in (ApplicationStatus.SAVED, ApplicationStatus.APPLIED):
            delta = (a.updated_at - a.applied_at).days
            if delta >= 0:
                days_to_response.append(delta)
    avg_days = round(sum(days_to_response) / len(days_to_response), 1) if days_to_response else None

    company_counts = Counter(a.company_name for a in apps)
    top_companies = [{"company": c, "count": n} for c, n in company_counts.most_common(5)]

    month_counts: dict[str, int] = {}
    for a in apps:
        key = a.created_at.strftime("%Y-%m")
        month_counts[key] = month_counts.get(key, 0) + 1
    applications_per_month = [
        {"month": m, "count": n}
        for m, n in sorted(month_counts.items())
    ]

    return ApplicationAnalytics(
        total=total,
        by_status=by_status,
        response_rate=response_rate,
        avg_days_to_response=avg_days,
        top_companies=top_companies,
        applications_per_month=applications_per_month,
    )


@router.get("/", response_model=list[ApplicationOut])
def list_applications(
    status: ApplicationStatus | None = Query(None, description="Filter by application status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(200, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Application).filter(Application.user_id == current_user.id)
    if status is not None:
        q = q.filter(Application.status == status)
    return q.order_by(Application.created_at.desc()).offset(skip).limit(limit).all()


@router.post("/", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
def create_application(
    body: ApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    application = Application(**body.model_dump(), user_id=current_user.id)
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


@router.get("/{application_id}", response_model=ApplicationOut)
def get_application(
    application_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return _get_owned(application_id, current_user.id, db)


@router.patch("/{application_id}", response_model=ApplicationOut)
def update_application(
    application_id: UUID,
    body: ApplicationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    application = _get_owned(application_id, current_user.id, db)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(application, field, value)
    db.commit()
    db.refresh(application)
    return application


@router.delete("/{application_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application(
    application_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    application = _get_owned(application_id, current_user.id, db)
    db.delete(application)
    db.commit()
