"""Tests for user profile endpoints."""
import pytest


class TestGetMe:
    def test_get_profile(self, client, auth_headers, test_user):
        resp = client.get("/api/v1/users/me", headers=auth_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["email"] == test_user.email
        assert "hashed_password" not in data

    def test_get_profile_unauthenticated(self, client):
        resp = client.get("/api/v1/users/me")
        assert resp.status_code in (401, 403)


class TestUpdateProfile:
    def test_update_full_name(self, client, auth_headers):
        resp = client.patch("/api/v1/users/me", json={"full_name": "Updated Name"}, headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["full_name"] == "Updated Name"

    def test_update_job_title_and_bio(self, client, auth_headers):
        resp = client.patch("/api/v1/users/me", json={
            "job_title": "Software Engineer",
            "bio": "Building cool stuff.",
        }, headers=auth_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["job_title"] == "Software Engineer"
        assert data["bio"] == "Building cool stuff."

    def test_update_unauthenticated(self, client):
        resp = client.patch("/api/v1/users/me", json={"full_name": "Hacker"})
        assert resp.status_code in (401, 403)


class TestStats:
    def test_get_stats(self, client, auth_headers):
        resp = client.get("/api/v1/users/me/stats", headers=auth_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert "total_documents" in data
        assert "total_analyses" in data
        assert "total_applications" in data

    def test_get_stats_unauthenticated(self, client):
        resp = client.get("/api/v1/users/me/stats")
        assert resp.status_code in (401, 403)


class TestChangePassword:
    def test_change_password_success(self, client, auth_headers):
        resp = client.post("/api/v1/users/me/change-password", json={
            "current_password": "TestPass123!",
            "new_password": "NewPass456!",
        }, headers=auth_headers)
        assert resp.status_code in (200, 204)

    def test_change_password_wrong_current(self, client, auth_headers):
        resp = client.post("/api/v1/users/me/change-password", json={
            "current_password": "WrongCurrent!",
            "new_password": "NewPass456!",
        }, headers=auth_headers)
        assert resp.status_code == 400

    def test_change_password_unauthenticated(self, client):
        resp = client.post("/api/v1/users/me/change-password", json={
            "current_password": "any",
            "new_password": "NewPass456!",
        })
        assert resp.status_code in (401, 403)


class TestDeleteAccount:
    def test_delete_account(self, client, auth_headers):
        resp = client.delete("/api/v1/users/me", headers=auth_headers)
        assert resp.status_code == 204

        # Subsequent request with same token should fail (user gone)
        resp2 = client.get("/api/v1/users/me", headers=auth_headers)
        assert resp2.status_code == 401

    def test_delete_unauthenticated(self, client):
        resp = client.delete("/api/v1/users/me")
        assert resp.status_code in (401, 403)
