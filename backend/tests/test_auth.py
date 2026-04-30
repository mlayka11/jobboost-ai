"""Tests for authentication endpoints."""
import pytest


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
        assert "refresh_token" in data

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


# ── Token refresh ──────────────────────────────────────────────────────────────

class TestRefresh:
    def test_refresh_success(self, client, test_user):
        login = client.post("/api/v1/auth/login", json={
            "email": "testuser@example.com",
            "password": "TestPass123!",
        })
        refresh_token = login.json()["refresh_token"]

        resp = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
        assert resp.status_code == 200
        assert "access_token" in resp.json()

    def test_refresh_invalid_token(self, client):
        resp = client.post("/api/v1/auth/refresh", json={"refresh_token": "invalid.token.here"})
        assert resp.status_code == 401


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
