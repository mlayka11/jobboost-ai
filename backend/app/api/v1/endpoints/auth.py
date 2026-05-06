import logging
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from jose import JWTError
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.core.rate_limit import limiter
from app.services.email_service import send_password_reset_email, send_verification_email
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    hash_token,
    verify_password,
    verify_token_hash,
)
from app.models.user import User
from app.schemas.user import AccessTokenOut, LoginRequest, TokenPair, UserCreate, UserOut

logger = logging.getLogger(__name__)

_REFRESH_COOKIE = "refresh_token"
_COOKIE_PATH = "/api/v1/auth"


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


router = APIRouter()


def _cookie_secure() -> bool:
    return settings.ENVIRONMENT == "production"


def _cookie_samesite() -> str:
    return "none" if settings.ENVIRONMENT == "production" else "strict"


def _set_refresh_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=_REFRESH_COOKIE,
        value=token,
        httponly=True,
        secure=_cookie_secure(),
        samesite=_cookie_samesite(),
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600,
        path=_COOKIE_PATH,
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=_REFRESH_COOKIE,
        path=_COOKIE_PATH,
        httponly=True,
        secure=_cookie_secure(),
        samesite=_cookie_samesite(),
    )


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def register(request: Request, body: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == body.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration failed. Please check your details.",
        )
    raw_token = secrets.token_urlsafe(32)
    user = User(
        email=body.email.lower(),
        hashed_password=hash_password(body.password),
        full_name=body.full_name.strip(),
        is_verified=False,
        verification_token=hash_token(raw_token),
        verification_token_expiry=datetime.now(timezone.utc) + timedelta(hours=24),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    verify_url = f"{settings.APP_URL}/verify-email?token={raw_token}"
    send_verification_email(user.email, verify_url)

    return user


@router.get("/verify-email", status_code=status.HTTP_200_OK)
@limiter.limit("10/minute")
def verify_email(request: Request, token: str, db: Session = Depends(get_db)):
    hashed = hash_token(token)
    user = db.query(User).filter(User.verification_token == hashed).first()
    if not user or user.verification_token_expiry is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired verification link")

    expiry = user.verification_token_expiry
    if expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=timezone.utc)
    if expiry < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Verification link has expired")

    user.is_verified = True
    user.verification_token = None
    user.verification_token_expiry = None
    db.commit()
    return {"message": "Email verified successfully. You can now log in."}


@router.post("/login", response_model=TokenPair)
@limiter.limit("10/minute")
def login(
    request: Request,
    body: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.email == body.email.lower(), User.is_active == True).first()
    # Always run bcrypt to prevent timing-based account enumeration
    _DUMMY_HASH = "$2b$12$GhvMmNVjRW29ulnudl.LbuAnUtN/LRfe1JsBm1Vb3zts2zB0fnkBu"
    password_ok = verify_password(body.password, user.hashed_password if user else _DUMMY_HASH) and user is not None
    if not user or not password_ok:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    if not user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email before logging in.",
        )

    refresh = create_refresh_token(str(user.id))
    user.refresh_token_hash = hash_token(refresh)
    db.commit()

    _set_refresh_cookie(response, refresh)
    return TokenPair(access_token=create_access_token(str(user.id)))


@router.post("/refresh", response_model=AccessTokenOut)
@limiter.limit("20/minute")
def refresh(request: Request, response: Response, db: Session = Depends(get_db)):
    token = request.cookies.get(_REFRESH_COOKIE)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="No refresh token")

    try:
        user_id = decode_token(token, expected_type="refresh")
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    user = db.query(User).filter(User.id == UUID(user_id), User.is_active == True).first()
    if not user or not user.refresh_token_hash or not verify_token_hash(token, user.refresh_token_hash):
        # Token reuse detected or session invalidated — wipe the cookie
        _clear_refresh_cookie(response)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    new_refresh = create_refresh_token(str(user.id))
    user.refresh_token_hash = hash_token(new_refresh)
    db.commit()

    _set_refresh_cookie(response, new_refresh)
    return AccessTokenOut(access_token=create_access_token(str(user.id)))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.refresh_token_hash = None
    db.commit()
    _clear_refresh_cookie(response)


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/forgot-password", status_code=status.HTTP_202_ACCEPTED)
@limiter.limit("3/minute")
def forgot_password(request: Request, body: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email.lower()).first()
    if not user:
        return {"message": "If that email exists, a reset link has been sent."}

    raw_token = secrets.token_urlsafe(32)
    user.reset_token = hash_token(raw_token)
    user.reset_token_expiry = datetime.now(timezone.utc) + timedelta(hours=1)
    db.commit()

    reset_url = f"{settings.APP_URL}/reset-password?token={raw_token}"
    send_password_reset_email(user.email, reset_url)

    return {"message": "If that email exists, a reset link has been sent."}


@router.post("/reset-password", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("5/minute")
def reset_password(request: Request, body: ResetPasswordRequest, db: Session = Depends(get_db)):
    if len(body.new_password) < 8:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Password must be at least 8 characters")

    user = db.query(User).filter(User.reset_token == hash_token(body.token)).first()
    if not user or user.reset_token_expiry is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset token")

    expiry = user.reset_token_expiry
    if expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=timezone.utc)
    if expiry < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Reset token has expired")

    user.hashed_password = hash_password(body.new_password)
    user.reset_token = None
    user.reset_token_expiry = None
    user.refresh_token_hash = None  # invalidate all active sessions
    db.commit()
