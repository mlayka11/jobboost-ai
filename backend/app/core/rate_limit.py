from fastapi import Request
from jose import JWTError, jwt
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import settings


def _get_client_ip(request: Request) -> str:
    """Return the real client IP, trusting X-Forwarded-For only in production."""
    if settings.ENVIRONMENT == "production":
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            # Use the last IP — it's appended by nginx and cannot be spoofed by the client
            return forwarded.split(",")[-1].strip()
    return get_remote_address(request)


def _rate_limit_key(request: Request) -> str:
    """Use authenticated user ID as rate limit key; fall back to IP for anonymous requests.
    This prevents IP rotation from bypassing per-user limits on AI endpoints."""
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        try:
            token = auth[7:]
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            user_id = payload.get("sub")
            if user_id:
                return f"user:{user_id}"
        except JWTError:
            pass
    return _get_client_ip(request)


limiter = Limiter(key_func=_rate_limit_key, default_limits=["200/minute"])
