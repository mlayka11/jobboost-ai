"""Tests for document endpoints."""
import io
import uuid
from unittest.mock import patch, MagicMock

import pytest

from app.models.document import Document, DocumentType


# ── Fixtures ──────────────────────────────────────────────────────────────────

@pytest.fixture
def test_document(db, test_user):
    doc = Document(
        owner_id=test_user.id,
        filename="resume.pdf",
        stored_filename="resume_stored.pdf",
        document_type=DocumentType.CV,
        file_size=2048,
        mime_type="application/pdf",
    )
    db.add(doc)
    db.flush()
    return doc


# ── List ──────────────────────────────────────────────────────────────────────

class TestListDocuments:
    def test_list_empty(self, client, auth_headers):
        resp = client.get("/api/v1/documents/", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json() == []

    def test_list_with_data(self, client, auth_headers, test_document):
        resp = client.get("/api/v1/documents/", headers=auth_headers)
        assert resp.status_code == 200
        assert len(resp.json()) == 1
        assert resp.json()[0]["filename"] == "resume.pdf"

    def test_list_unauthenticated(self, client):
        resp = client.get("/api/v1/documents/")
        assert resp.status_code in (401, 403)


# ── Upload ────────────────────────────────────────────────────────────────────

class TestUploadDocument:
    def test_upload_pdf_success(self, client, auth_headers):
        fake_pdf = b"%PDF-1.4 1 0 obj << /Type /Catalog >> endobj"

        with patch("app.api.v1.endpoints.documents.validate_and_save_file",
                   return_value=("cv.pdf", "stored_name.pdf", len(fake_pdf), "application/pdf")):
            resp = client.post(
                "/api/v1/documents/upload",
                files={"file": ("cv.pdf", io.BytesIO(fake_pdf), "application/pdf")},
                data={"document_type": "cv"},
                headers=auth_headers,
            )
        assert resp.status_code == 201
        data = resp.json()
        assert data["filename"] == "cv.pdf"
        assert data["document_type"] == "cv"

    def test_upload_unauthenticated(self, client):
        fake_pdf = b"%PDF-1.4 fake"
        resp = client.post(
            "/api/v1/documents/upload",
            files={"file": ("cv.pdf", io.BytesIO(fake_pdf), "application/pdf")},
            data={"document_type": "cv"},
        )
        assert resp.status_code in (401, 403)

    def test_upload_invalid_type(self, client, auth_headers):
        with patch("app.api.v1.endpoints.documents.validate_and_save_file",
                   side_effect=Exception("Unsupported file type")):
            resp = client.post(
                "/api/v1/documents/upload",
                files={"file": ("cv.exe", io.BytesIO(b"MZ\x90\x00"), "application/octet-stream")},
                data={"document_type": "cv"},
                headers=auth_headers,
            )
        assert resp.status_code in (400, 422, 500)


# ── Delete ────────────────────────────────────────────────────────────────────

class TestDeleteDocument:
    def test_delete_own_document(self, client, auth_headers, test_document):
        with patch("app.api.v1.endpoints.documents.delete_file"):
            resp = client.delete(f"/api/v1/documents/{test_document.id}", headers=auth_headers)
        assert resp.status_code == 204

        # Verify it's gone
        list_resp = client.get("/api/v1/documents/", headers=auth_headers)
        assert list_resp.json() == []

    def test_delete_nonexistent(self, client, auth_headers):
        with patch("app.api.v1.endpoints.documents.delete_file"):
            resp = client.delete(f"/api/v1/documents/{uuid.uuid4()}", headers=auth_headers)
        assert resp.status_code == 404

    def test_cannot_delete_other_users_document(self, client, db, test_document):
        reg = client.post("/api/v1/auth/register", json={
            "email": "other2@example.com",
            "password": "OtherPass123!",
            "full_name": "Other User",
        })
        login = client.post("/api/v1/auth/login", json={
            "email": "other2@example.com",
            "password": "OtherPass123!",
        })
        other_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        with patch("app.api.v1.endpoints.documents.delete_file"):
            resp = client.delete(f"/api/v1/documents/{test_document.id}", headers=other_headers)
        assert resp.status_code == 404

    def test_delete_unauthenticated(self, client, test_document):
        resp = client.delete(f"/api/v1/documents/{test_document.id}")
        assert resp.status_code in (401, 403)


# ── Health sanity ─────────────────────────────────────────────────────────────

def test_health_endpoint(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"
