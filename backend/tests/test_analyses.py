"""Tests for analysis endpoints (no real AI calls — mocked)."""
import uuid
from unittest.mock import patch

import pytest

from app.models.analysis import Analysis, AnalysisType
from app.models.document import Document, DocumentType


# ── Fixtures ──────────────────────────────────────────────────────────────────

@pytest.fixture
def test_document(db, test_user):
    doc = Document(
        owner_id=test_user.id,
        filename="cv.pdf",
        stored_filename="cv_stored.pdf",
        document_type=DocumentType.CV,
        file_size=1024,
        mime_type="application/pdf",
    )
    db.add(doc)
    db.flush()
    return doc


@pytest.fixture
def test_analysis(db, test_user, test_document):
    analysis = Analysis(
        user_id=test_user.id,
        document_id=test_document.id,
        analysis_type=AnalysisType.CV_ANALYSIS,
        result={"overall_score": 78, "summary": "Good CV."},
        model_used="mistral-small",
    )
    db.add(analysis)
    db.flush()
    return analysis


# ── List & count ──────────────────────────────────────────────────────────────

class TestListAnalyses:
    def test_list_empty(self, client, auth_headers):
        resp = client.get("/api/v1/analyses/", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_list_with_data(self, client, auth_headers, test_analysis):
        resp = client.get("/api/v1/analyses/", headers=auth_headers)
        assert resp.status_code == 200
        assert len(resp.json()) == 1

    def test_list_pagination(self, client, auth_headers, test_analysis):
        resp = client.get("/api/v1/analyses/?skip=0&limit=1", headers=auth_headers)
        assert resp.status_code == 200
        assert len(resp.json()) == 1

        resp2 = client.get("/api/v1/analyses/?skip=1&limit=1", headers=auth_headers)
        assert resp2.status_code == 200
        assert len(resp2.json()) == 0

    def test_list_filter_by_type(self, client, auth_headers, test_analysis):
        resp = client.get("/api/v1/analyses/?analysis_type=cv_analysis", headers=auth_headers)
        assert resp.status_code == 200
        assert len(resp.json()) == 1

        resp2 = client.get("/api/v1/analyses/?analysis_type=cover_letter", headers=auth_headers)
        assert resp2.status_code == 200
        assert len(resp2.json()) == 0

    def test_list_unauthenticated(self, client):
        resp = client.get("/api/v1/analyses/")
        assert resp.status_code in (401, 403)


class TestCountAnalyses:
    def test_count_empty(self, client, auth_headers):
        resp = client.get("/api/v1/analyses/count", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["count"] == 0

    def test_count_with_data(self, client, auth_headers, test_analysis):
        resp = client.get("/api/v1/analyses/count", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["count"] == 1

    def test_count_by_type(self, client, auth_headers, test_analysis):
        resp = client.get("/api/v1/analyses/count?analysis_type=cv_analysis", headers=auth_headers)
        assert resp.json()["count"] == 1

        resp2 = client.get("/api/v1/analyses/count?analysis_type=cover_letter", headers=auth_headers)
        assert resp2.json()["count"] == 0


class TestGetAnalysis:
    def test_get_by_id(self, client, auth_headers, test_analysis):
        resp = client.get(f"/api/v1/analyses/{test_analysis.id}", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["id"] == str(test_analysis.id)

    def test_get_nonexistent(self, client, auth_headers):
        resp = client.get(f"/api/v1/analyses/{uuid.uuid4()}", headers=auth_headers)
        assert resp.status_code == 404

    def test_cannot_access_other_users_analysis(self, client, db, test_analysis):
        # Register a second user and try to access the first user's analysis
        reg = client.post("/api/v1/auth/register", json={
            "email": "other@example.com",
            "password": "OtherPass123!",
            "full_name": "Other User",
        })
        assert reg.status_code == 201

        login = client.post("/api/v1/auth/login", json={
            "email": "other@example.com",
            "password": "OtherPass123!",
        })
        other_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        resp = client.get(f"/api/v1/analyses/{test_analysis.id}", headers=other_headers)
        assert resp.status_code == 404


# ── AI endpoints (mocked) ─────────────────────────────────────────────────────

MOCK_CV_RESULT = {
    "overall_score": 82,
    "summary": "Strong CV.",
    "structure": {"score": 80, "feedback": "Good."},
    "clarity": {"score": 85, "feedback": "Clear."},
    "strengths": ["Python"],
    "weaknesses": [],
    "action_items": [],
    "keywords": {"found": ["Python"], "missing": []},
    "_model": "mistral-small",
}


class TestAnalyzeCV:
    def test_analyze_cv_mocked(self, client, auth_headers, test_document):
        with patch("app.api.v1.endpoints.analyses.cv_analyses.ai_service.analyze_cv", return_value=MOCK_CV_RESULT), \
             patch("app.api.v1.endpoints.analyses.cv_analyses.extract_text_from_file", return_value="CV text here"):
            resp = client.post("/api/v1/analyses/cv", json={
                "document_id": str(test_document.id),
            }, headers=auth_headers)
        assert resp.status_code == 201
        assert resp.json()["analysis_type"] == "cv_analysis"

    def test_analyze_cv_document_not_found(self, client, auth_headers):
        resp = client.post("/api/v1/analyses/cv", json={
            "document_id": str(uuid.uuid4()),
        }, headers=auth_headers)
        assert resp.status_code == 404

    def test_analyze_cv_unauthenticated(self, client, test_document):
        resp = client.post("/api/v1/analyses/cv", json={"document_id": str(test_document.id)})
        assert resp.status_code in (401, 403)
