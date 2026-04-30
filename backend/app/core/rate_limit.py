from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import settings


def _get_client_ip(request: Request) -> str:
    """Return the real client IP, trusting X-Forwarded-For only in production
    (where a reverse proxy is guaranteed to set it correctly)."""
    if settings.ENVIRONMENT == "production":
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            return forwarded.split(",")[0].strip()
    return get_remote_address(request)


limiter = Limiter(key_func=_get_client_ip, default_limits=["200/minute"])
