"""Tests for rate limiting enforcement on protected endpoints."""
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
    This is the opposite of the autouse disable_rate_limits fixture.
    We explicitly enable SlowAPI to test rate limiting behavior.
    """
    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    
    # Disable the mock that normally bypasses rate limiting
    # Let the real limiter work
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


# ── Registration Rate Limit (5/minute) ─────────────────────────────────────

class TestRegistrationRateLimit:
    """Test that /register endpoint respects 5/minute rate limit."""

    def test_register_rate_limit_threshold(self, client_with_rate_limits):
        """
        Verify that 5 registration requests succeed but the 6th fails with 429.
        """
        base_payload = {
            "email": "rateLimitTest{i}@example.com",
            "password": "StrongPass123!",
            "full_name": "Test User",
        }

        # First 5 should succeed
        for i in range(5):
            resp = client_with_rate_limits.post(
                "/api/v1/auth/register",
                json={
                    "email": f"rateLimitTest{i}@example.com",
                    "password": "StrongPass123!",
                    "full_name": f"Test User {i}",
                },
            )
            assert resp.status_code in (201, 400), f"Unexpected status for request {i+1}: {resp.status_code}"
            
        # 6th request should be rate limited
        resp = client_with_rate_limits.post(
            "/api/v1/auth/register",
            json={
                "email": "rateLimitTest999@example.com",
                "password": "StrongPass123!",
                "full_name": "Should Fail",
            },
        )
        assert resp.status_code == 429, f"Expected 429, got {resp.status_code}"


# ── Login Rate Limit (10/minute) ───────────────────────────────────────────

class TestLoginRateLimit:
    """Test that /login endpoint respects 10/minute rate limit."""

    def test_login_rate_limit_threshold(self, client_with_rate_limits, test_user_for_rate_limit):
        """
        Verify that 10 login attempts succeed but the 11th fails with 429.
        """
        credentials = {
            "email": "ratelimit_test@example.com",
            "password": "RateLimitPass123!",
        }

        # First 10 attempts should succeed or fail with auth error (not 429)
        for i in range(10):
            resp = client_with_rate_limits.post("/api/v1/auth/login", json=credentials)
            assert resp.status_code in (200, 401), f"Unexpected status for attempt {i+1}: {resp.status_code}"

        # 11th attempt should be rate limited
        resp = client_with_rate_limits.post("/api/v1/auth/login", json=credentials)
        assert resp.status_code == 429, f"Expected 429, got {resp.status_code}"


# ── Forgot Password Rate Limit (3/minute) ──────────────────────────────────

class TestForgotPasswordRateLimit:
    """Test that /forgot-password endpoint respects 3/minute rate limit."""

    def test_forgot_password_rate_limit_threshold(self, client_with_rate_limits):
        """
        Verify that 3 forgot-password requests succeed but the 4th fails with 429.
        """
        # First 3 requests should succeed (always return 202)
        for i in range(3):
            resp = client_with_rate_limits.post(
                "/api/v1/auth/forgot-password",
                json={"email": f"test{i}@example.com"},
            )
            assert resp.status_code == 202, f"Unexpected status for request {i+1}: {resp.status_code}"

        # 4th request should be rate limited
        resp = client_with_rate_limits.post(
            "/api/v1/auth/forgot-password",
            json={"email": "test999@example.com"},
        )
        assert resp.status_code == 429, f"Expected 429, got {resp.status_code}"


# ── Reset Password Rate Limit (5/minute) ───────────────────────────────────

class TestResetPasswordRateLimit:
    """Test that /reset-password endpoint respects 5/minute rate limit."""

    def test_reset_password_rate_limit_threshold(self, client_with_rate_limits):
        """
        Verify that 5 reset-password attempts succeed but the 6th fails with 429.
        (Attempts will fail auth-wise, but we're testing rate limit, not auth logic.)
        """
        base_payload = {
            "token": "some-invalid-token",
            "new_password": "NewStrongPass123!",
        }

        # First 5 requests should succeed or fail with 400 (not 429)
        for i in range(5):
            resp = client_with_rate_limits.post("/api/v1/auth/reset-password", json=base_payload)
            assert resp.status_code in (204, 400), f"Unexpected status for request {i+1}: {resp.status_code}"

        # 6th request should be rate limited
        resp = client_with_rate_limits.post("/api/v1/auth/reset-password", json=base_payload)
        assert resp.status_code == 429, f"Expected 429, got {resp.status_code}"


# ── Refresh Token Rate Limit (20/minute) ───────────────────────────────────

class TestRefreshTokenRateLimit:
    """Test that /refresh endpoint respects 20/minute rate limit."""

    def test_refresh_rate_limit_threshold(self, client_with_rate_limits):
        """
        Verify that 20 refresh attempts are allowed but the 21st gets rate limited.
        (Requests will fail auth-wise, but we're testing rate limiting, not auth logic.)
        """
        payload = {"refresh_token": "invalid-token"}

        # First 20 requests should succeed or fail with auth error (not 429)
        for i in range(20):
            resp = client_with_rate_limits.post("/api/v1/auth/refresh", json=payload)
            assert resp.status_code in (200, 401), f"Unexpected status for attempt {i+1}: {resp.status_code}"

        # 21st attempt should be rate limited
        resp = client_with_rate_limits.post("/api/v1/auth/refresh", json=payload)
        assert resp.status_code == 429, f"Expected 429, got {resp.status_code}"
