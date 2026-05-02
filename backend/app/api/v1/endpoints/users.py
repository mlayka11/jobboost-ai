import logging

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
from app.schemas.user import ChangePasswordRequest, UserOut, UserStats, UserUpdate
from app.services.file_service import delete_file

logger = logging.getLogger(__name__)

router = APIRouter()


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
