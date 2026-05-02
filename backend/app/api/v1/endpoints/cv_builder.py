import secrets
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.rate_limit import limiter
from app.models.saved_cv import SavedCV
from app.models.user import User
from app.schemas.analysis import (
    CVExportRequest,
    CVOptimizeRequest,
    SavedCVCreate,
    SavedCVOut,
    SavedCVUpdate,
)
from app.services import ai_service
from app.services.cv_service import generate_cv_docx, generate_cv_pdf

router = APIRouter()


@router.post("/optimize")
@limiter.limit("5/minute")
def optimize_cv(
    request: Request,
    body: CVOptimizeRequest,
    current_user: User = Depends(get_current_user),
):
    raw_data = body.data.model_dump()
    result = ai_service.optimize_cv_data(raw_data, body.target_job, body.output_language)
    if "parse_error" in result:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI service returned an unexpected response format. Please try again.",
        )
    result.pop("_model", None)
    return result


@router.post("/export")
def export_cv(
    body: CVExportRequest,
    current_user: User = Depends(get_current_user),
):
    data = body.data.model_dump()
    fmt = body.output_format
    tmpl = body.template

    if fmt == "pdf":
        content = generate_cv_pdf(data, tmpl)
        media_type = "application/pdf"
        filename = f"cv_{tmpl}.pdf"
    else:
        content = generate_cv_docx(data, tmpl)
        media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        filename = f"cv_{tmpl}.docx"

    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# ── Saved CVs CRUD ─────────────────────────────────────────────────────────────

@router.get("/saved", response_model=list[SavedCVOut])
def list_saved_cvs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(SavedCV)
        .filter(SavedCV.user_id == current_user.id)
        .order_by(SavedCV.updated_at.desc())
        .all()
    )


@router.post("/saved", response_model=SavedCVOut, status_code=status.HTTP_201_CREATED)
def save_cv(
    body: SavedCVCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    saved = SavedCV(
        user_id=current_user.id,
        name=body.name,
        data=body.data.model_dump(),
    )
    db.add(saved)
    db.commit()
    db.refresh(saved)
    return saved


@router.put("/saved/{cv_id}", response_model=SavedCVOut)
def update_saved_cv(
    cv_id: UUID,
    body: SavedCVUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    saved = (
        db.query(SavedCV)
        .filter(SavedCV.id == cv_id, SavedCV.user_id == current_user.id)
        .first()
    )
    if not saved:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved CV not found")
    if body.name is not None:
        saved.name = body.name
    if body.data is not None:
        saved.data = body.data.model_dump()
    from datetime import datetime, timezone
    saved.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(saved)
    return saved


@router.delete("/saved/{cv_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_saved_cv(
    cv_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    saved = (
        db.query(SavedCV)
        .filter(SavedCV.id == cv_id, SavedCV.user_id == current_user.id)
        .first()
    )
    if not saved:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved CV not found")
    db.delete(saved)
    db.commit()


# ── Public CV sharing ──────────────────────────────────────────────────────────

@router.post("/saved/{cv_id}/share")
def share_cv(
    cv_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    saved = (
        db.query(SavedCV)
        .filter(SavedCV.id == cv_id, SavedCV.user_id == current_user.id)
        .first()
    )
    if not saved:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved CV not found")
    if not saved.share_token:
        saved.share_token = secrets.token_urlsafe(32)
        db.commit()
        db.refresh(saved)
    return {"share_token": saved.share_token, "share_url": f"/cv/{saved.share_token}"}


@router.delete("/saved/{cv_id}/share", status_code=status.HTTP_204_NO_CONTENT)
def unshare_cv(
    cv_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    saved = (
        db.query(SavedCV)
        .filter(SavedCV.id == cv_id, SavedCV.user_id == current_user.id)
        .first()
    )
    if not saved:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved CV not found")
    saved.share_token = None
    db.commit()


@router.get("/public/{token}")
def get_public_cv(token: str, db: Session = Depends(get_db)):
    saved = db.query(SavedCV).filter(SavedCV.share_token == token).first()
    if not saved:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="CV not found or sharing disabled")
    return {"name": saved.name, "data": saved.data}


# ── CV Diff ────────────────────────────────────────────────────────────────────

@router.get("/saved/{cv_id_a}/diff/{cv_id_b}")
def diff_cvs(
    cv_id_a: UUID,
    cv_id_b: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cv_a = db.query(SavedCV).filter(SavedCV.id == cv_id_a, SavedCV.user_id == current_user.id).first()
    cv_b = db.query(SavedCV).filter(SavedCV.id == cv_id_b, SavedCV.user_id == current_user.id).first()
    if not cv_a or not cv_b:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="One or both CVs not found")
    return {
        "cv_a": {"id": str(cv_a.id), "name": cv_a.name, "data": cv_a.data, "updated_at": cv_a.updated_at},
        "cv_b": {"id": str(cv_b.id), "name": cv_b.name, "data": cv_b.data, "updated_at": cv_b.updated_at},
    }
