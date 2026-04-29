"""Tests for application tracking endpoints."""
import uuid
from datetime import datetime, timezone

import pytest

from app.models.application import Application, ApplicationStatus


@pytest.fixture
def test_application(db, test_user):
    application = Application(
        user_id=test_user.id,
        company_name="Google",
        job_title="Software Engineer",
        status=ApplicationStatus.SAVED,
    )
    db.add(application)
    db.flush()
    return application


# ── List ──────────────────────────────────────────────────────────────────────

class TestListApplications:
    def test_list_empty(self, client, auth_headers):
        resp = client.get("/api/v1/applications/", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_list_with_data(self, client, auth_headers, test_application):
        resp = client.get("/api/v1/applications/", headers=auth_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) == 1
        assert data[0]["company_name"] == "Google"

    def test_list_filter_status(self, client, auth_headers, test_application, db, test_user):
        # Create another with different status
        app2 = Application(
            user_id=test_user.id,
            company_name="Meta",
            job_title="SRE",
            status=ApplicationStatus.APPLIED,
        )
        db.add(app2)
        db.flush()

        resp = client.get("/api/v1/applications/?status=saved", headers=auth_headers)
        assert len(resp.json()) == 1
        assert resp.json()[0]["company_name"] == "Google"

        resp2 = client.get("/api/v1/applications/?status=applied", headers=auth_headers)
        assert len(resp2.json()) == 1
        assert resp2.json()[0]["company_name"] == "Meta"

    def test_list_unauthenticated(self, client):
        resp = client.get("/api/v1/applications/")
        assert resp.status_code in (401, 403)


# ── Create ────────────────────────────────────────────────────────────────────

class TestCreateApplication:
    def test_create_success(self, client, auth_headers):
        payload = {
            "company_name": "Microsoft",
            "job_title": "Product Manager",
            "status": "applied",
            "notes": "Remote role",
        }
        resp = client.post("/api/v1/applications/", json=payload, headers=auth_headers)
        assert resp.status_code == 201
        data = resp.json()
        assert data["company_name"] == "Microsoft"
        assert data["status"] == "applied"
        assert "id" in data

    def test_create_minimal(self, client, auth_headers):
        payload = {
            "company_name": "Amazon",
            "job_title": "Cloud Dev",
        }
        resp = client.post("/api/v1/applications/", json=payload, headers=auth_headers)
        assert resp.status_code == 201
        assert resp.json()["status"] == "saved"

    def test_create_invalid_status(self, client, auth_headers):
        payload = {
            "company_name": "Netflix",
            "job_title": "UI Engineer",
            "status": "watching",
        }
        resp = client.post("/api/v1/applications/", json=payload, headers=auth_headers)
        assert resp.status_code == 422

    def test_create_empty_fields(self, client, auth_headers):
        payload = {"company_name": "", "job_title": "Dev"}
        resp = client.post("/api/v1/applications/", json=payload, headers=auth_headers)
        assert resp.status_code == 422


# ── Get ───────────────────────────────────────────────────────────────────────

class TestGetApplication:
    def test_get_success(self, client, auth_headers, test_application):
        resp = client.get(f"/api/v1/applications/{test_application.id}", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["company_name"] == "Google"

    def test_get_nonexistent(self, client, auth_headers):
        resp = client.get(f"/api/v1/applications/{uuid.uuid4()}", headers=auth_headers)
        assert resp.status_code == 404

    def test_get_other_user_forbidden(self, client, db, test_application):
        # Register other user
        client.post("/api/v1/auth/register", json={
            "email": "other_app@example.com",
            "password": "Pass123!",
            "full_name": "Other",
        })
        login = client.post("/api/v1/auth/login", json={"email": "other_app@example.com", "password": "Pass123!"})
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        resp = client.get(f"/api/v1/applications/{test_application.id}", headers=headers)
        assert resp.status_code == 404


# ── Update ────────────────────────────────────────────────────────────────────

class TestUpdateApplication:
    def test_update_status(self, client, auth_headers, test_application):
        resp = client.patch(
            f"/api/v1/applications/{test_application.id}",
            json={"status": "interview"},
            headers=auth_headers,
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "interview"

    def test_update_notes_and_date(self, client, auth_headers, test_application):
        now = datetime.now(timezone.utc).isoformat()
        resp = client.patch(
            f"/api/v1/applications/{test_application.id}",
            json={"notes": "First interview done", "applied_at": now},
            headers=auth_headers,
        )
        assert resp.status_code == 200
        assert resp.json()["notes"] == "First interview done"
        assert resp.json()["applied_at"] is not None

    def test_update_invalid_status(self, client, auth_headers, test_application):
        resp = client.patch(
            f"/api/v1/applications/{test_application.id}",
            json={"status": "fired"},
            headers=auth_headers,
        )
        assert resp.status_code == 422


# ── Delete ────────────────────────────────────────────────────────────────────

class TestDeleteApplication:
    def test_delete_success(self, client, auth_headers, test_application):
        resp = client.delete(f"/api/v1/applications/{test_application.id}", headers=auth_headers)
        assert resp.status_code == 204
        
        # Verify gone
        check = client.get(f"/api/v1/applications/{test_application.id}", headers=auth_headers)
        assert check.status_code == 404

    def test_delete_nonexistent(self, client, auth_headers):
        resp = client.delete(f"/api/v1/applications/{uuid.uuid4()}", headers=auth_headers)
        assert resp.status_code == 404
