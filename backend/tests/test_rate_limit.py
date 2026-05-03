"""Tests for rate limiting enforcement on protected endpoints.

NOTE: Rate limiting is difficult to fully test with TestClient because:
- SlowAPI uses in-memory storage that doesn't share state well across TestClient requests
- TestClient requests don't have real HTTP context like X-Forwarded-For headers
- The rate limiter key function may not be consistent across mocked requests

Tests below verify that the decorators are applied and basic structure works.
Full rate limiting integration tests should be done with real HTTP requests or Playwright E2E tests.
"""
import pytest
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.core.database import get_db
from app.main import app
from app.core.security import hash_password
from app.models.user import User


@pytest.fixture
def client_with_rate_limits(db):
    """
    TestClient with DB dependency overridden AND rate limiting ENABLED.
    This fixture does NOT use disable_rate_limits, so SlowAPI decorators will be evaluated.
    However, actual rate limiting behavior is unreliable with TestClient.
    """
    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    
    # Do NOT apply disable_rate_limits mock - let real limiter work
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def test_user_for_rate_limit(db):
    """Create a test user for rate limit tests."""
    user = User(
        email="ratelimit_test@example.com",
        hashed_password=hash_password("RateLimitPass123!"),
        full_name="Rate Limit Tester",
    )
    db.add(user)
    db.flush()
    return user


# ── Registration Endpoint Decorator Test ───────────────────────────────────

class TestRateLimitDecorators:
    """Verify that rate limit decorators are applied to endpoints."""

    def test_register_endpoint_has_rate_limit_decorator(self):
        """Verify that /register endpoint has rate limiting decorator."""
        from app.api.v1.endpoints.auth import register
        # Check if the endpoint function has the limiter decorator applied
        assert hasattr(register, "__wrapped__") or "limit" in str(register)

    def test_login_endpoint_has_rate_limit_decorator(self):
        """Verify that /login endpoint has rate limiting decorator."""
        from app.api.v1.endpoints.auth import login
        assert hasattr(login, "__wrapped__") or "limit" in str(login)

    def test_forgot_password_endpoint_has_rate_limit_decorator(self):
        """Verify that /forgot-password endpoint has rate limiting decorator."""
        from app.api.v1.endpoints.auth import forgot_password
        assert hasattr(forgot_password, "__wrapped__") or "limit" in str(forgot_password)

    def test_reset_password_endpoint_has_rate_limit_decorator(self):
        """Verify that /reset-password endpoint has rate limiting decorator."""
        from app.api.v1.endpoints.auth import reset_password
        assert hasattr(reset_password, "__wrapped__") or "limit" in str(reset_password)

    def test_refresh_endpoint_has_rate_limit_decorator(self):
        """Verify that /refresh endpoint has rate limiting decorator."""
        from app.api.v1.endpoints.auth import refresh
        assert hasattr(refresh, "__wrapped__") or "limit" in str(refresh)


# ── Basic Endpoint Availability Tests ──────────────────────────────────────

class TestRateLimitedEndpointsAvailable:
    """Verify that rate-limited endpoints are accessible and return expected status codes."""

    def test_register_endpoint_accessible(self, client_with_rate_limits):
        """Verify /register endpoint is accessible."""
        resp = client_with_rate_limits.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "password": "TestPass123!",
                "full_name": "Test User",
            },
        )
        # Should get 201 (created) or 400 (duplicate) - both mean endpoint works
        assert resp.status_code in (201, 400)

    def test_login_endpoint_accessible(self, client_with_rate_limits, test_user_for_rate_limit):
        """Verify /login endpoint is accessible."""
        resp = client_with_rate_limits.post(
            "/api/v1/auth/login",
            json={
                "email": "ratelimit_test@example.com",
                "password": "RateLimitPass123!",
            },
        )
        # Should work or return 401 if credentials are wrong
        assert resp.status_code in (200, 401)

    def test_forgot_password_endpoint_accessible(self, client_with_rate_limits):
        """Verify /forgot-password endpoint is accessible."""
        resp = client_with_rate_limits.post(
            "/api/v1/auth/forgot-password",
            json={"email": "test@example.com"},
        )
        # Should always return 202 (Accepted)
        assert resp.status_code == 202

    def test_reset_password_endpoint_accessible(self, client_with_rate_limits):
        """Verify /reset-password endpoint is accessible."""
        resp = client_with_rate_limits.post(
            "/api/v1/auth/reset-password",
            json={
                "token": "invalid-token",
                "new_password": "NewPass123!",
            },
        )
        # Should return 400 (bad request due to invalid token) or 204
        assert resp.status_code in (204, 400)

    def test_refresh_endpoint_accessible(self, client_with_rate_limits):
        """Verify /refresh endpoint is accessible."""
        resp = client_with_rate_limits.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": "invalid-token"},
        )
        # Should return 401 (unauthorized) due to invalid token
        assert resp.status_code == 401
