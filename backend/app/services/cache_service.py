"""
Redis-backed cache for AI analysis results.
Falls back silently when Redis is unavailable — callers always get a result.
"""

import hashlib
import json
import logging
from typing import Any

import redis as redis_lib

from app.core.config import settings

logger = logging.getLogger(__name__)

_client: redis_lib.Redis | None = None
_checked = False


def _get_client() -> redis_lib.Redis | None:
    global _client, _checked
    if _checked:
        return _client
    _checked = True
    if not settings.REDIS_URL:
        return None
    try:
        r = redis_lib.from_url(settings.REDIS_URL, decode_responses=True, socket_connect_timeout=2)
        r.ping()
        _client = r
        logger.info("Redis cache connected at %s", settings.REDIS_URL)
    except Exception as exc:
        logger.warning("Redis unavailable (%s) — AI caching disabled", exc)
    return _client


def make_cache_key(namespace: str, **kwargs: Any) -> str:
    payload = json.dumps(kwargs, sort_keys=True, ensure_ascii=False)
    digest = hashlib.sha256(payload.encode()).hexdigest()[:24]
    return f"jobboost:ai:{namespace}:{digest}"


def get_cached(key: str) -> dict | None:
    r = _get_client()
    if r is None:
        return None
    try:
        raw = r.get(key)
        return json.loads(raw) if raw else None
    except Exception as exc:
        logger.debug("Cache get error: %s", exc)
        return None


def set_cached(key: str, value: dict, ttl: int = 3600) -> None:
    r = _get_client()
    if r is None:
        return
    try:
        r.setex(key, ttl, json.dumps(value, ensure_ascii=False))
    except Exception as exc:
        logger.debug("Cache set error: %s", exc)


def invalidate_prefix(prefix: str) -> None:
    """Delete all keys matching a prefix pattern — used in tests / admin."""
    r = _get_client()
    if r is None:
        return
    try:
        keys = r.keys(f"{prefix}*")
        if keys:
            r.delete(*keys)
    except Exception as exc:
        logger.debug("Cache invalidate error: %s", exc)
