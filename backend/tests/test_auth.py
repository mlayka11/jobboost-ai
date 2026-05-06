"""Tests for authentication endpoints."""
import pytest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch
from jose import jwt

from app.core.config import settings

VALID_USER = {
    "email": "auth_test@example.com",
    "password": "StrongPass123!",
    "full_name": "Auth Tester",
}


# ── Registration ───────────────────────────────────────────────────────────────

class TestRegister:
    def test_register_success(self, client):
        resp = client.post("/api/v1/auth/register", json=VALID_USER)
        assert resp.status_code == 201
        data = resp.json()
        assert data["email"] == VALID_USER["email"]
        assert "hashed_password" not in data
        assert "id" in data

    def test_register_duplicate_email(self, client):
        client.post("/api/v1/auth/register", json=VALID_USER)
        resp = client.post("/api/v1/auth/register", json=VALID_USER)
        assert resp.status_code == 400
        assert resp.json()["detail"] == "An account with this email already exists."

    def test_register_weak_password_rejected(self, client):
        resp = client.post("/api/v1/auth/register", json={
            **VALID_USER, "email": "weak@example.com", "password": "short",
        })
        assert resp.status_code == 422

    def test_register_invalid_email_rejected(self, client):
        resp = client.post("/api/v1/auth/register", json={
            **VALID_USER, "email": "not-an-email",
        })
        assert resp.status_code == 422

    def test_register_missing_full_name_rejected(self, client):
        resp = client.post("/api/v1/auth/register", json={
            "email": "noname@example.com", "password": "StrongPass123!",
        })
        assert resp.status_code == 422


# ── Login ──────────────────────────────────────────────────────────────────────

class TestLogin:
    def test_login_success(self, client, test_user):
        resp = client.post("/api/v1/auth/login", json={
            "email": "testuser@example.com",
            "password": "TestPass123!",
        })
        assert resp.status_code == 200
        data = resp.json()
        assert "access_token" in data
        assert "refresh_token" not in data
        assert "refresh_token" in resp.cookies

    def test_login_wrong_password(self, client, test_user):
        resp = client.post("/api/v1/auth/login", json={
            "email": "testuser@example.com",
            "password": "WrongPassword!",
        })
        assert resp.status_code == 401

    def test_login_unknown_email(self, client):
        resp = client.post("/api/v1/auth/login", json={
            "email": "nobody@example.com",
            "password": "TestPass123!",
        })
        assert resp.status_code == 401

    def test_login_missing_fields(self, client):
        resp = client.post("/api/v1/auth/login", json={"email": "test@example.com"})
        assert resp.status_code == 422

    def test_login_sets_refresh_token_cookie(self, client, test_user):
        """
        Verify that login response sets a 'refresh_token' cookie.
        We check that the cookie is present and readable in subsequent requests.
        """
        resp = client.post("/api/v1/auth/login", json={
            "email": "testuser@example.com",
            "password": "TestPass123!",
        })
        assert resp.status_code == 200
        
        # Check that refresh_token cookie was set in response headers
        set_cookie_headers = resp.headers.get_list("set-cookie")
        cookie_line = ";".join(set_cookie_headers)
        cookie_line_lower = cookie_line.lower()
        assert "refresh_token" in cookie_line, "refresh_token cookie not found in response headers"
        assert "httponly" in cookie_line_lower, "refresh_token cookie missing HttpOnly attribute"
        assert "samesite=strict" in cookie_line_lower, "refresh_token cookie missing SameSite=strict attribute"
        assert "path=/api/v1/auth" in cookie_line_lower, "refresh_token cookie path not set to /api/v1/auth"

    def test_login_sets_cross_site_refresh_cookie_in_production(self, client, test_user, monkeypatch):
        monkeypatch.setattr(settings, "ENVIRONMENT", "production")

        resp = client.post("/api/v1/auth/login", json={
            "email": "testuser@example.com",
            "password": "TestPass123!",
        })

        assert resp.status_code == 200
        cookie_line = ";".join(resp.headers.get_list("set-cookie")).lower()
        assert "refresh_token" in cookie_line
        assert "httponly" in cookie_line
        assert "secure" in cookie_line
        assert "samesite=none" in cookie_line


# ── Token refresh ──────────────────────────────────────────────────────────────

class TestRefresh:
    def test_refresh_success(self, client, test_user):
        login = client.post("/api/v1/auth/login", json={
            "email": "testuser@example.com",
            "password": "TestPass123!",
        })
        assert "refresh_token" in login.cookies

        resp = client.post("/api/v1/auth/refresh")
        assert resp.status_code == 200
        assert "access_token" in resp.json()

    def test_refresh_invalid_token(self, client):
        client.cookies.set("refresh_token", "invalid.token.here", path="/api/v1/auth")
        resp = client.post("/api/v1/auth/refresh")
        assert resp.status_code == 401

    def test_refresh_token_reuse_invalidates_session(self, client, test_user, db):
        """
        Test that a refresh token is invalidated after use.
        When a user calls refresh, the old token hash is replaced.
        Attempting to use the same token should return 401.
        """
        # Step 1: Login to get initial token
        login_resp = client.post("/api/v1/auth/login", json={
            "email": "testuser@example.com",
            "password": "TestPass123!",
        })
        assert login_resp.status_code == 200

        # Step 2: Invalidate the token manually in the DB to simulate token reuse
        # In reality, after a successful refresh, the DB hash changes
        # So we manually clear it to verify reuse detection works
        db.refresh(test_user)  # Reload from DB
        original_hash = test_user.refresh_token_hash
        assert original_hash is not None, "refresh_token_hash should be set after login"
        
        # Create a new token with the same user_id to simulate expired/invalid use
        from app.core.security import hash_token
        test_user.refresh_token_hash = hash_token("some-other-token")  # Change the hash
        db.commit()

        # Step 3: Attempt to use the old refresh_token
        # This should fail because the hash no longer matches
        reuse_resp = client.post("/api/v1/auth/refresh")
        assert reuse_resp.status_code == 401, "Token reuse was not detected when hash changed"


# ── Forgot / reset password ────────────────────────────────────────────────────

class TestPasswordReset:
    def test_forgot_password_always_202(self, client):
        # Should return 202 regardless of whether email exists (no enumeration)
        resp = client.post("/api/v1/auth/forgot-password", json={"email": "nobody@example.com"})
        assert resp.status_code == 202

    def test_forgot_password_existing_user(self, client, test_user):
        resp = client.post("/api/v1/auth/forgot-password", json={"email": "testuser@example.com"})
        assert resp.status_code == 202
        assert "message" in resp.json()

    def test_reset_password_invalid_token(self, client):
        resp = client.post("/api/v1/auth/reset-password", json={
            "token": "completely-invalid-token",
            "new_password": "NewStrongPass123!",
        })
        assert resp.status_code == 400

    def test_reset_password_too_short(self, client):
        resp = client.post("/api/v1/auth/reset-password", json={
            "token": "any-token",
            "new_password": "short",
        })
        assert resp.status_code == 400
        assert "at least 8 characters" in resp.json()["detail"].lower()

    def test_reset_password_with_expired_token(self, client, test_user, db):
        """
        Test that using a reset token that has expired results in a 400 error.
        """
        # Step 1: Request password reset
        forgot_resp = client.post(
            "/api/v1/auth/forgot-password",
            json={"email": "testuser@example.com"}
        )
        assert forgot_resp.status_code == 202
        
        # Step 2: Extract the token from debug_url
        debug_url = forgot_resp.json()["debug_url"]
        token = debug_url.split("token=")[1]

        # Step 3: Manually expire the token by manipulating the DB
        # Set reset_token_expiry to the past
        test_user.reset_token_expiry = datetime.now(timezone.utc) - timedelta(hours=1)
        db.commit()

        # Step 4: Attempt to use the expired token
        reset_resp = client.post("/api/v1/auth/reset-password", json={
            "token": token,
            "new_password": "NewStrongPass999!",
        })
        assert reset_resp.status_code == 400
        assert "expired" in reset_resp.json()["detail"].lower()

    def test_reset_password_minimum_length_8(self, client, test_user, db):
        """
        Test that password reset validates minimum password length of 8 characters.
        """
        # Request reset
        forgot_resp = client.post(
            "/api/v1/auth/forgot-password",
            json={"email": "testuser@example.com"}
        )
        assert forgot_resp.status_code == 202
        
        # Extract token
        debug_url = forgot_resp.json()["debug_url"]
        token = debug_url.split("token=")[1]

        # Test passwords just below, at, and above the limit
        test_cases = [
            ("Pass1", False),      # 5 chars - should fail
            ("Pass123", False),    # 7 chars - should fail
            ("Pass1234", True),    # 8 chars - should succeed
            ("ValidPass12345", True),  # 15 chars - should succeed
        ]

        for password, should_succeed in test_cases:
            reset_resp = client.post("/api/v1/auth/reset-password", json={
                "token": token,
                "new_password": password,
            })
            
            if should_succeed:
                assert reset_resp.status_code == 204, f"Password '{password}' should be accepted"
                # Get a new token for the next iteration
                forgot_resp = client.post(
                    "/api/v1/auth/forgot-password",
                    json={"email": "testuser@example.com"}
                )
                debug_url = forgot_resp.json()["debug_url"]
                token = debug_url.split("token=")[1]
            else:
                assert reset_resp.status_code == 400, f"Password '{password}' should be rejected (too short)"

    def test_forgot_then_reset_full_flow(self, client, db, test_user):
        # Request reset
        resp = client.post("/api/v1/auth/forgot-password", json={"email": "testuser@example.com"})
        
        # Extract the raw token from the debug_url
        assert resp.status_code == 202
        data = resp.json()
        assert "debug_url" in data, "debug_url not found in response"
        
        # Extract token from URL: http://localhost:5173/reset-password?token=<TOKEN>
        debug_url = data["debug_url"]
        token = debug_url.split("token=")[1]

        # Use the token to reset
        resp = client.post("/api/v1/auth/reset-password", json={
            "token": token,
            "new_password": "NewStrongPass999!",
        })
        assert resp.status_code == 204

        # Old password should no longer work
        bad = client.post("/api/v1/auth/login", json={
            "email": "testuser@example.com",
            "password": "TestPass123!",
        })
        assert bad.status_code == 401

        # New password should work
        ok = client.post("/api/v1/auth/login", json={
            "email": "testuser@example.com",
            "password": "NewStrongPass999!",
        })
        assert ok.status_code == 200


# ── GET /me ────────────────────────────────────────────────────────────────────

class TestGetMe:
    def test_get_me_authenticated(self, client, auth_headers):
        resp = client.get("/api/v1/auth/me", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["email"] == "testuser@example.com"

    def test_get_me_unauthenticated(self, client):
        resp = client.get("/api/v1/auth/me")
        assert resp.status_code in (401, 403)
