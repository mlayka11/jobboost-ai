"""Tests for CV Builder endpoints (AI and file generation are mocked)."""
import uuid
from unittest.mock import patch

import pytest

MINIMAL_CV = {
    "full_name": "Jane Doe",
    "email": "jane@example.com",
    "phone": "+1 555 000 0000",
    "location": "Paris, France",
    "summary": "A software engineer with 5 years of experience.",
    "experience": [
        {
            "company": "Acme Corp",
            "position": "Software Engineer",
            "start_date": "Jan 2020",
            "end_date": "Present",
            "description": "Developed backend services.",
            "bullets": [],
        }
    ],
    "education": [
        {
            "institution": "MIT",
            "degree": "BSc",
            "field": "Computer Science",
            "start_date": "Sep 2016",
            "end_date": "Jun 2020",
        }
    ],
    "skills": ["Python", "FastAPI"],
    "languages": [{"language": "English", "level": "Native"}],
    "projects": [],
    "certifications": [],
}


# ── Auth guard ──────────────────────────────────────────────────────────────────

def test_optimize_requires_auth(client):
    resp = client.post("/api/v1/cv-builder/optimize", json={"data": MINIMAL_CV})
    assert resp.status_code in (401, 403)


def test_export_requires_auth(client):
    resp = client.post("/api/v1/cv-builder/export", json={"data": MINIMAL_CV, "output_format": "pdf"})
    assert resp.status_code in (401, 403)


def test_saved_list_requires_auth(client):
    resp = client.get("/api/v1/cv-builder/saved")
    assert resp.status_code in (401, 403)


# ── Optimize ────────────────────────────────────────────────────────────────────

@patch("app.api.v1.endpoints.cv_builder.ai_service.optimize_cv_data")
def test_optimize_success(mock_opt, client, auth_headers):
    mock_opt.return_value = {**MINIMAL_CV, "summary": "Enhanced summary."}
    resp = client.post(
        "/api/v1/cv-builder/optimize",
        json={"data": MINIMAL_CV, "target_job": "Backend Engineer", "output_language": "en"},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert resp.json()["full_name"] == "Jane Doe"
    mock_opt.assert_called_once()


@patch("app.api.v1.endpoints.cv_builder.ai_service.optimize_cv_data")
def test_optimize_ai_parse_error_returns_502(mock_opt, client, auth_headers):
    mock_opt.return_value = {"parse_error": "bad response from model"}
    resp = client.post(
        "/api/v1/cv-builder/optimize",
        json={"data": MINIMAL_CV},
        headers=auth_headers,
    )
    assert resp.status_code == 502


def test_optimize_invalid_language(client, auth_headers):
    resp = client.post(
        "/api/v1/cv-builder/optimize",
        json={"data": MINIMAL_CV, "output_language": "xx"},
        headers=auth_headers,
    )
    assert resp.status_code == 422


# ── Export ──────────────────────────────────────────────────────────────────────

@patch("app.api.v1.endpoints.cv_builder.generate_cv_pdf")
def test_export_pdf(mock_pdf, client, auth_headers):
    mock_pdf.return_value = b"%PDF-fake"
    resp = client.post(
        "/api/v1/cv-builder/export",
        json={"data": MINIMAL_CV, "output_format": "pdf", "template": "modern"},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert resp.headers["content-type"] == "application/pdf"
    assert "attachment" in resp.headers["content-disposition"]
    assert "cv_modern.pdf" in resp.headers["content-disposition"]
    mock_pdf.assert_called_once()


@patch("app.api.v1.endpoints.cv_builder.generate_cv_docx")
def test_export_docx(mock_docx, client, auth_headers):
    mock_docx.return_value = b"PK-fake-docx"
    resp = client.post(
        "/api/v1/cv-builder/export",
        json={"data": MINIMAL_CV, "output_format": "docx", "template": "classic"},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert "wordprocessingml" in resp.headers["content-type"]
    assert "cv_classic.docx" in resp.headers["content-disposition"]


@patch("app.api.v1.endpoints.cv_builder.generate_cv_docx")
def test_export_docx_executive_template(mock_docx, client, auth_headers):
    mock_docx.return_value = b"PK-fake-docx"
    resp = client.post(
        "/api/v1/cv-builder/export",
        json={"data": MINIMAL_CV, "output_format": "docx", "template": "executive"},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert "cv_executive.docx" in resp.headers["content-disposition"]
    mock_docx.assert_called_once()


@patch("app.api.v1.endpoints.cv_builder.generate_cv_pdf")
def test_export_pdf_tech_template(mock_pdf, client, auth_headers):
    mock_pdf.return_value = b"%PDF-fake"
    resp = client.post(
        "/api/v1/cv-builder/export",
        json={"data": MINIMAL_CV, "output_format": "pdf", "template": "tech"},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert "cv_tech.pdf" in resp.headers["content-disposition"]
    mock_pdf.assert_called_once()


def test_export_invalid_format(client, auth_headers):
    resp = client.post(
        "/api/v1/cv-builder/export",
        json={"data": MINIMAL_CV, "output_format": "txt"},
        headers=auth_headers,
    )
    assert resp.status_code == 422


def test_export_invalid_template(client, auth_headers):
    resp = client.post(
        "/api/v1/cv-builder/export",
        json={"data": MINIMAL_CV, "template": "fancy"},
        headers=auth_headers,
    )
    assert resp.status_code == 422


# ── Saved CVs CRUD ──────────────────────────────────────────────────────────────

def test_save_cv(client, auth_headers):
    resp = client.post(
        "/api/v1/cv-builder/saved",
        json={"name": "My Test CV", "data": MINIMAL_CV},
        headers=auth_headers,
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["name"] == "My Test CV"
    assert data["data"]["full_name"] == "Jane Doe"
    assert "id" in data
    assert "created_at" in data
    assert "updated_at" in data


def test_save_cv_default_name(client, auth_headers):
    resp = client.post(
        "/api/v1/cv-builder/saved",
        json={"data": MINIMAL_CV},
        headers=auth_headers,
    )
    assert resp.status_code == 201
    assert resp.json()["name"] == "Untitled CV"


def test_save_cv_empty_name_rejected(client, auth_headers):
    resp = client.post(
        "/api/v1/cv-builder/saved",
        json={"name": "   ", "data": MINIMAL_CV},
        headers=auth_headers,
    )
    assert resp.status_code == 422


def test_list_saved_cvs_empty(client, auth_headers):
    resp = client.get("/api/v1/cv-builder/saved", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json() == []


def test_list_saved_cvs(client, auth_headers):
    client.post("/api/v1/cv-builder/saved", json={"name": "CV A", "data": MINIMAL_CV}, headers=auth_headers)
    client.post("/api/v1/cv-builder/saved", json={"name": "CV B", "data": MINIMAL_CV}, headers=auth_headers)
    resp = client.get("/api/v1/cv-builder/saved", headers=auth_headers)
    assert resp.status_code == 200
    names = [item["name"] for item in resp.json()]
    assert "CV A" in names
    assert "CV B" in names


def test_update_saved_cv_name(client, auth_headers):
    save_resp = client.post(
        "/api/v1/cv-builder/saved",
        json={"name": "Original", "data": MINIMAL_CV},
        headers=auth_headers,
    )
    cv_id = save_resp.json()["id"]
    resp = client.put(
        f"/api/v1/cv-builder/saved/{cv_id}",
        json={"name": "Renamed"},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert resp.json()["name"] == "Renamed"


def test_update_saved_cv_data(client, auth_headers):
    save_resp = client.post(
        "/api/v1/cv-builder/saved",
        json={"name": "Update Me", "data": MINIMAL_CV},
        headers=auth_headers,
    )
    cv_id = save_resp.json()["id"]
    updated_cv = {**MINIMAL_CV, "full_name": "John Updated"}
    resp = client.put(
        f"/api/v1/cv-builder/saved/{cv_id}",
        json={"data": updated_cv},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert resp.json()["data"]["full_name"] == "John Updated"


def test_delete_saved_cv(client, auth_headers):
    save_resp = client.post(
        "/api/v1/cv-builder/saved",
        json={"name": "To Delete", "data": MINIMAL_CV},
        headers=auth_headers,
    )
    cv_id = save_resp.json()["id"]
    resp = client.delete(f"/api/v1/cv-builder/saved/{cv_id}", headers=auth_headers)
    assert resp.status_code == 204
    ids = [item["id"] for item in client.get("/api/v1/cv-builder/saved", headers=auth_headers).json()]
    assert cv_id not in ids


def test_update_nonexistent_cv_returns_404(client, auth_headers):
    resp = client.put(
        f"/api/v1/cv-builder/saved/{uuid.uuid4()}",
        json={"name": "Ghost"},
        headers=auth_headers,
    )
    assert resp.status_code == 404


def test_delete_nonexistent_cv_returns_404(client, auth_headers):
    resp = client.delete(f"/api/v1/cv-builder/saved/{uuid.uuid4()}", headers=auth_headers)
    assert resp.status_code == 404


def test_ownership_isolation(client, db, auth_headers):
    """A user cannot read or delete another user's saved CVs."""
    from app.core.security import hash_password
    from app.models.saved_cv import SavedCV
    from app.models.user import User

    other = User(
        email="other_cv@example.com",
        hashed_password=hash_password("OtherPass123!"),
        full_name="Other User",
    )
    db.add(other)
    db.flush()

    other_cv = SavedCV(user_id=other.id, name="Other's CV", data=MINIMAL_CV)
    db.add(other_cv)
    db.flush()

    # Our test user should not see the other user's CV
    resp = client.get("/api/v1/cv-builder/saved", headers=auth_headers)
    assert resp.status_code == 200
    assert str(other_cv.id) not in [item["id"] for item in resp.json()]

    # Cannot delete it either
    resp = client.delete(f"/api/v1/cv-builder/saved/{other_cv.id}", headers=auth_headers)
    assert resp.status_code == 404
