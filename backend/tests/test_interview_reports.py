"""Tests for interview report endpoints (community interview experience sharing)."""
import uuid
from datetime import date

import pytest

from app.core.security import hash_password
from app.models.interview_report import InterviewReport
from app.models.user import User


# ── Helpers ───────────────────────────────────────────────────────────────────

MINIMAL_REPORT = {
    "company_name": "Acme Corp",
    "job_title": "Software Engineer",
    "questions": ["Tell me about yourself.", "What is your biggest strength?"],
    "difficulty": "medium",
    "outcome": "pending",
    "interview_date": str(date.today()),
    "is_anonymous": True,
}


def _register_and_login(client, email: str, password: str = "OtherPass123!") -> dict:
    client.post("/api/v1/auth/register", json={
        "email": email,
        "password": password,
        "full_name": "Other Tester",
    })
    login = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


# ── Auth guard ────────────────────────────────────────────────────────────────

class TestAuthGuard:
    def test_list_requires_auth(self, client):
        resp = client.get("/api/v1/interview-reports/")
        assert resp.status_code in (401, 403)

    def test_create_requires_auth(self, client):
        resp = client.post("/api/v1/interview-reports/", json=MINIMAL_REPORT)
        assert resp.status_code in (401, 403)

    def test_delete_requires_auth(self, client):
        resp = client.delete(f"/api/v1/interview-reports/{uuid.uuid4()}")
        assert resp.status_code in (401, 403)


# ── Create ────────────────────────────────────────────────────────────────────

class TestCreateReport:
    def test_create_success(self, client, auth_headers):
        resp = client.post("/api/v1/interview-reports/", json=MINIMAL_REPORT, headers=auth_headers)
        assert resp.status_code == 201
        data = resp.json()
        assert data["company_name"] == "Acme Corp"
        assert data["job_title"] == "Software Engineer"
        assert len(data["questions"]) == 2
        assert data["difficulty"] == "medium"
        assert data["outcome"] == "pending"
        assert data["is_anonymous"] is True
        assert "id" in data
        assert "created_at" in data

    def test_create_is_own_true(self, client, auth_headers):
        resp = client.post("/api/v1/interview-reports/", json=MINIMAL_REPORT, headers=auth_headers)
        assert resp.status_code == 201
        assert resp.json()["is_own"] is True

    def test_create_anonymous_hides_name(self, client, auth_headers):
        payload = {**MINIMAL_REPORT, "is_anonymous": True}
        resp = client.post("/api/v1/interview-reports/", json=payload, headers=auth_headers)
        assert resp.status_code == 201
        assert resp.json()["submitted_by"] is None

    def test_create_not_anonymous_shows_name(self, client, auth_headers, test_user):
        payload = {**MINIMAL_REPORT, "is_anonymous": False}
        resp = client.post("/api/v1/interview-reports/", json=payload, headers=auth_headers)
        assert resp.status_code == 201
        assert resp.json()["submitted_by"] == test_user.full_name

    def test_create_minimal_no_optional_fields(self, client, auth_headers):
        payload = {
            "company_name": "Startup",
            "job_title": "Backend Dev",
            "questions": ["How do you handle stress?"],
        }
        resp = client.post("/api/v1/interview-reports/", json=payload, headers=auth_headers)
        assert resp.status_code == 201
        data = resp.json()
        assert data["difficulty"] is None
        assert data["outcome"] is None
        assert data["interview_date"] is None

    # Validation errors
    def test_create_empty_company_name_rejected(self, client, auth_headers):
        payload = {**MINIMAL_REPORT, "company_name": "   "}
        resp = client.post("/api/v1/interview-reports/", json=payload, headers=auth_headers)
        assert resp.status_code == 422

    def test_create_empty_job_title_rejected(self, client, auth_headers):
        payload = {**MINIMAL_REPORT, "job_title": ""}
        resp = client.post("/api/v1/interview-reports/", json=payload, headers=auth_headers)
        assert resp.status_code == 422

    def test_create_no_questions_rejected(self, client, auth_headers):
        payload = {**MINIMAL_REPORT, "questions": []}
        resp = client.post("/api/v1/interview-reports/", json=payload, headers=auth_headers)
        assert resp.status_code == 422

    def test_create_blank_only_questions_rejected(self, client, auth_headers):
        payload = {**MINIMAL_REPORT, "questions": ["   ", "  "]}
        resp = client.post("/api/v1/interview-reports/", json=payload, headers=auth_headers)
        assert resp.status_code == 422

    def test_create_invalid_difficulty_rejected(self, client, auth_headers):
        payload = {**MINIMAL_REPORT, "difficulty": "extreme"}
        resp = client.post("/api/v1/interview-reports/", json=payload, headers=auth_headers)
        assert resp.status_code == 422

    def test_create_invalid_outcome_rejected(self, client, auth_headers):
        payload = {**MINIMAL_REPORT, "outcome": "ghosted"}
        resp = client.post("/api/v1/interview-reports/", json=payload, headers=auth_headers)
        assert resp.status_code == 422

    def test_create_company_name_too_long_rejected(self, client, auth_headers):
        payload = {**MINIMAL_REPORT, "company_name": "A" * 256}
        resp = client.post("/api/v1/interview-reports/", json=payload, headers=auth_headers)
        assert resp.status_code == 422

    def test_create_all_valid_difficulties(self, client, auth_headers):
        for difficulty in ("easy", "medium", "hard"):
            payload = {**MINIMAL_REPORT, "difficulty": difficulty}
            resp = client.post("/api/v1/interview-reports/", json=payload, headers=auth_headers)
            assert resp.status_code == 201, f"Failed for difficulty={difficulty}"

    def test_create_all_valid_outcomes(self, client, auth_headers):
        for outcome in ("offer", "rejected", "withdrew", "pending"):
            payload = {**MINIMAL_REPORT, "outcome": outcome}
            resp = client.post("/api/v1/interview-reports/", json=payload, headers=auth_headers)
            assert resp.status_code == 201, f"Failed for outcome={outcome}"


# ── List / Search ─────────────────────────────────────────────────────────────

class TestListReports:
    def test_list_empty(self, client, auth_headers):
        resp = client.get("/api/v1/interview-reports/", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_list_shows_all_reports(self, client, auth_headers):
        client.post("/api/v1/interview-reports/", json={**MINIMAL_REPORT, "company_name": "Alpha"}, headers=auth_headers)
        client.post("/api/v1/interview-reports/", json={**MINIMAL_REPORT, "company_name": "Beta"}, headers=auth_headers)
        resp = client.get("/api/v1/interview-reports/", headers=auth_headers)
        assert resp.status_code == 200
        names = [r["company_name"] for r in resp.json()]
        assert "Alpha" in names
        assert "Beta" in names

    def test_list_includes_other_users_reports(self, client, auth_headers):
        # Reports from other users should also be visible (it's a community feature)
        other_headers = _register_and_login(client, "community@example.com")
        client.post("/api/v1/interview-reports/", json={**MINIMAL_REPORT, "company_name": "Community Corp"}, headers=other_headers)
        resp = client.get("/api/v1/interview-reports/", headers=auth_headers)
        assert resp.status_code == 200
        names = [r["company_name"] for r in resp.json()]
        assert "Community Corp" in names

    def test_list_other_users_report_is_own_false(self, client, auth_headers):
        other_headers = _register_and_login(client, "other_own@example.com")
        client.post("/api/v1/interview-reports/", json=MINIMAL_REPORT, headers=other_headers)
        resp = client.get("/api/v1/interview-reports/", headers=auth_headers)
        assert resp.status_code == 200
        others = [r for r in resp.json() if r["is_own"] is False]
        assert len(others) >= 1

    def test_search_by_company(self, client, auth_headers):
        client.post("/api/v1/interview-reports/", json={**MINIMAL_REPORT, "company_name": "UniqueCompanyXYZ"}, headers=auth_headers)
        resp = client.get("/api/v1/interview-reports/?company=UniqueCompanyXYZ", headers=auth_headers)
        assert resp.status_code == 200
        assert len(resp.json()) >= 1
        assert all("UniqueCompanyXYZ" in r["company_name"] for r in resp.json())

    def test_search_by_company_case_insensitive(self, client, auth_headers):
        client.post("/api/v1/interview-reports/", json={**MINIMAL_REPORT, "company_name": "MixedCase"}, headers=auth_headers)
        resp = client.get("/api/v1/interview-reports/?company=mixedcase", headers=auth_headers)
        assert resp.status_code == 200
        assert len(resp.json()) >= 1

    def test_search_by_job(self, client, auth_headers):
        client.post("/api/v1/interview-reports/", json={**MINIMAL_REPORT, "job_title": "UniqueRoleABC"}, headers=auth_headers)
        resp = client.get("/api/v1/interview-reports/?job=UniqueRoleABC", headers=auth_headers)
        assert resp.status_code == 200
        assert len(resp.json()) >= 1

    def test_search_no_match_returns_empty(self, client, auth_headers):
        resp = client.get("/api/v1/interview-reports/?company=ZZZNOMATCH999", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_pagination_skip(self, client, auth_headers):
        for i in range(3):
            client.post("/api/v1/interview-reports/", json={**MINIMAL_REPORT, "company_name": f"PagCorp{i}"}, headers=auth_headers)
        resp1 = client.get("/api/v1/interview-reports/?skip=0&limit=2", headers=auth_headers)
        resp2 = client.get("/api/v1/interview-reports/?skip=2&limit=2", headers=auth_headers)
        assert resp1.status_code == 200
        assert resp2.status_code == 200
        # IDs should not overlap
        ids1 = {r["id"] for r in resp1.json()}
        ids2 = {r["id"] for r in resp2.json()}
        assert ids1.isdisjoint(ids2)

    def test_limit_max_100(self, client, auth_headers):
        resp = client.get("/api/v1/interview-reports/?limit=101", headers=auth_headers)
        assert resp.status_code == 422

    def test_skip_negative_rejected(self, client, auth_headers):
        resp = client.get("/api/v1/interview-reports/?skip=-1", headers=auth_headers)
        assert resp.status_code == 422


# ── Delete ────────────────────────────────────────────────────────────────────

class TestDeleteReport:
    def test_delete_own_report(self, client, auth_headers):
        create_resp = client.post("/api/v1/interview-reports/", json=MINIMAL_REPORT, headers=auth_headers)
        report_id = create_resp.json()["id"]
        resp = client.delete(f"/api/v1/interview-reports/{report_id}", headers=auth_headers)
        assert resp.status_code == 204

        # Should no longer appear in list
        list_resp = client.get("/api/v1/interview-reports/", headers=auth_headers)
        ids = [r["id"] for r in list_resp.json()]
        assert report_id not in ids

    def test_delete_nonexistent_returns_404(self, client, auth_headers):
        resp = client.delete(f"/api/v1/interview-reports/{uuid.uuid4()}", headers=auth_headers)
        assert resp.status_code == 404

    def test_cannot_delete_other_users_report(self, client, auth_headers):
        other_headers = _register_and_login(client, "nodelete@example.com")
        create_resp = client.post("/api/v1/interview-reports/", json=MINIMAL_REPORT, headers=other_headers)
        report_id = create_resp.json()["id"]

        # Our user tries to delete the other's report
        resp = client.delete(f"/api/v1/interview-reports/{report_id}", headers=auth_headers)
        assert resp.status_code == 404

    def test_delete_unauthenticated(self, client):
        resp = client.delete(f"/api/v1/interview-reports/{uuid.uuid4()}")
        assert resp.status_code in (401, 403)
