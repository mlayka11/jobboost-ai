"""Tests for advanced analysis endpoints: cover letter, interview prep,
job match, technical interview, run-code, evaluate-code, evaluate-answer,
and LaTeX export. All AI and file I/O calls are mocked."""
import uuid
from unittest.mock import patch

import pytest

from app.models.analysis import Analysis, AnalysisType
from app.models.document import Document, DocumentType


# ── Fixtures ──────────────────────────────────────────────────────────────────

@pytest.fixture
def cv_doc(db, test_user):
    doc = Document(
        owner_id=test_user.id,
        filename="my_cv.pdf",
        stored_filename="my_cv_stored.pdf",
        document_type=DocumentType.CV,
        file_size=4096,
        mime_type="application/pdf",
    )
    db.add(doc)
    db.flush()
    return doc


@pytest.fixture
def cover_letter_analysis(db, test_user, cv_doc):
    analysis = Analysis(
        user_id=test_user.id,
        document_id=cv_doc.id,
        analysis_type=AnalysisType.COVER_LETTER,
        result={"cover_letter": "Dear Hiring Manager,\n\nI am excited to apply for this role.\n\nYours sincerely,\nJane Doe"},
        model_used="mistral-small",
    )
    db.add(analysis)
    db.flush()
    return analysis


@pytest.fixture
def cv_analysis_obj(db, test_user, cv_doc):
    analysis = Analysis(
        user_id=test_user.id,
        document_id=cv_doc.id,
        analysis_type=AnalysisType.CV_ANALYSIS,
        result={"overall_score": 75, "summary": "Decent CV."},
        model_used="mistral-small",
    )
    db.add(analysis)
    db.flush()
    return analysis


# ── Cover Letter ──────────────────────────────────────────────────────────────

MOCK_COVER_LETTER_RESULT = {
    "cover_letter": "Dear Hiring Manager,\n\nI am a perfect fit.\n\nBest,",
    "tone": "professional",
    "_model": "mistral-small",
}


class TestCoverLetter:
    def test_generate_success(self, client, auth_headers, cv_doc):
        with patch("app.api.v1.endpoints.analyses.cv_analyses.ai_service.generate_cover_letter", return_value=MOCK_COVER_LETTER_RESULT), \
             patch("app.api.v1.endpoints.analyses.cv_analyses.extract_text_from_file", return_value="My CV content here"):
            resp = client.post("/api/v1/analyses/cover-letter", json={
                "document_id": str(cv_doc.id),
                "job_description": "We are looking for a FastAPI developer.",
                "tone": "professional",
            }, headers=auth_headers)
        assert resp.status_code == 201
        assert resp.json()["analysis_type"] == "cover_letter"

    def test_generate_requires_auth(self, client, cv_doc):
        resp = client.post("/api/v1/analyses/cover-letter", json={
            "document_id": str(cv_doc.id),
            "job_description": "Some job.",
        })
        assert resp.status_code in (401, 403)

    def test_generate_document_not_found(self, client, auth_headers):
        with patch("app.api.v1.endpoints.analyses.cv_analyses.extract_text_from_file", return_value="text"):
            resp = client.post("/api/v1/analyses/cover-letter", json={
                "document_id": str(uuid.uuid4()),
                "job_description": "Some job.",
            }, headers=auth_headers)
        assert resp.status_code == 404

    def test_generate_empty_text_returns_422(self, client, auth_headers, cv_doc):
        with patch("app.api.v1.endpoints.analyses.cv_analyses.extract_text_from_file", return_value="   "):
            resp = client.post("/api/v1/analyses/cover-letter", json={
                "document_id": str(cv_doc.id),
                "job_description": "Some job.",
            }, headers=auth_headers)
        assert resp.status_code == 422

    def test_generate_parse_error_returns_502(self, client, auth_headers, cv_doc):
        with patch("app.api.v1.endpoints.analyses.cv_analyses.ai_service.generate_cover_letter", return_value={"parse_error": "bad"}), \
             patch("app.api.v1.endpoints.analyses.cv_analyses.extract_text_from_file", return_value="CV text"):
            resp = client.post("/api/v1/analyses/cover-letter", json={
                "document_id": str(cv_doc.id),
                "job_description": "Some job.",
            }, headers=auth_headers)
        assert resp.status_code == 502


# ── Interview Prep ────────────────────────────────────────────────────────────

MOCK_INTERVIEW_PREP_RESULT = {
    "questions": [
        {"question": "Why do you want this job?", "tip": "Be specific."},
        {"question": "Describe a challenge you overcame.", "tip": "Use STAR method."},
    ],
    "_model": "mistral-small",
}


class TestInterviewPrep:
    def test_generate_success(self, client, auth_headers, cv_doc):
        with patch("app.api.v1.endpoints.analyses.cv_analyses.ai_service.prepare_interview", return_value=MOCK_INTERVIEW_PREP_RESULT), \
             patch("app.api.v1.endpoints.analyses.cv_analyses.extract_text_from_file", return_value="My CV text"):
            resp = client.post("/api/v1/analyses/interview-prep", json={
                "document_id": str(cv_doc.id),
                "job_description": "Backend role",
                "num_questions": 2,
            }, headers=auth_headers)
        assert resp.status_code == 201
        assert resp.json()["analysis_type"] == "interview_prep"

    def test_requires_auth(self, client, cv_doc):
        resp = client.post("/api/v1/analyses/interview-prep", json={
            "document_id": str(cv_doc.id),
            "job_description": "Some job.",
        })
        assert resp.status_code in (401, 403)

    def test_document_not_found(self, client, auth_headers):
        with patch("app.api.v1.endpoints.analyses.cv_analyses.extract_text_from_file", return_value="text"):
            resp = client.post("/api/v1/analyses/interview-prep", json={
                "document_id": str(uuid.uuid4()),
                "job_description": "Backend role",
            }, headers=auth_headers)
        assert resp.status_code == 404

    def test_empty_cv_text_returns_422(self, client, auth_headers, cv_doc):
        with patch("app.api.v1.endpoints.analyses.cv_analyses.extract_text_from_file", return_value=""):
            resp = client.post("/api/v1/analyses/interview-prep", json={
                "document_id": str(cv_doc.id),
                "job_description": "Backend role",
            }, headers=auth_headers)
        assert resp.status_code == 422

    def test_parse_error_returns_502(self, client, auth_headers, cv_doc):
        with patch("app.api.v1.endpoints.analyses.cv_analyses.ai_service.prepare_interview", return_value={"parse_error": "bad"}), \
             patch("app.api.v1.endpoints.analyses.cv_analyses.extract_text_from_file", return_value="CV text"):
            resp = client.post("/api/v1/analyses/interview-prep", json={
                "document_id": str(cv_doc.id),
                "job_description": "Backend role",
            }, headers=auth_headers)
        assert resp.status_code == 502


# ── CV Job Match ──────────────────────────────────────────────────────────────

MOCK_MATCH_RESULT = {
    "match_score": 85,
    "matching_skills": ["Python", "FastAPI"],
    "missing_skills": ["Docker"],
    "recommendations": ["Add Docker to your CV."],
    "_model": "mistral-small",
}


class TestCVJobMatch:
    def test_match_success(self, client, auth_headers, cv_doc):
        with patch("app.api.v1.endpoints.analyses.cv_analyses.ai_service.match_cv_to_job", return_value=MOCK_MATCH_RESULT), \
             patch("app.api.v1.endpoints.analyses.cv_analyses.extract_text_from_file", return_value="My CV content"):
            resp = client.post("/api/v1/analyses/match", json={
                "document_id": str(cv_doc.id),
                "job_description": "Looking for a Python/FastAPI developer with Docker.",
            }, headers=auth_headers)
        assert resp.status_code == 201
        assert resp.json()["analysis_type"] == "cv_job_match"

    def test_match_requires_auth(self, client, cv_doc):
        resp = client.post("/api/v1/analyses/match", json={
            "document_id": str(cv_doc.id),
            "job_description": "Some job.",
        })
        assert resp.status_code in (401, 403)

    def test_match_document_not_found(self, client, auth_headers):
        resp = client.post("/api/v1/analyses/match", json={
            "document_id": str(uuid.uuid4()),
            "job_description": "Some job.",
        }, headers=auth_headers)
        assert resp.status_code == 404

    def test_match_empty_text_returns_422(self, client, auth_headers, cv_doc):
        with patch("app.api.v1.endpoints.analyses.cv_analyses.extract_text_from_file", return_value=""):
            resp = client.post("/api/v1/analyses/match", json={
                "document_id": str(cv_doc.id),
                "job_description": "Some job.",
            }, headers=auth_headers)
        assert resp.status_code == 422

    def test_match_parse_error_returns_502(self, client, auth_headers, cv_doc):
        with patch("app.api.v1.endpoints.analyses.cv_analyses.ai_service.match_cv_to_job", return_value={"parse_error": "oops"}), \
             patch("app.api.v1.endpoints.analyses.cv_analyses.extract_text_from_file", return_value="CV text"):
            resp = client.post("/api/v1/analyses/match", json={
                "document_id": str(cv_doc.id),
                "job_description": "Some job.",
            }, headers=auth_headers)
        assert resp.status_code == 502


# ── Technical Interview by Topic ──────────────────────────────────────────────

MOCK_TOPIC_INTERVIEW_RESULT = {
    "questions": [
        {"question": "Explain Python's GIL.", "tip": "Focus on threads."},
    ],
    "_model": "mistral-small",
}


class TestTechnicalInterview:
    def test_topic_interview_success(self, client, auth_headers):
        with patch("app.api.v1.endpoints.analyses.interview_code.ai_service.prepare_topic_interview", return_value=MOCK_TOPIC_INTERVIEW_RESULT):
            resp = client.post("/api/v1/analyses/technical-interview", json={
                "topic": "Python",
                "num_questions": 1,
            }, headers=auth_headers)
        assert resp.status_code == 201

    def test_topic_interview_requires_auth(self, client):
        resp = client.post("/api/v1/analyses/technical-interview", json={"topic": "Python"})
        assert resp.status_code in (401, 403)

    def test_topic_interview_with_context(self, client, auth_headers):
        with patch("app.api.v1.endpoints.analyses.interview_code.ai_service.prepare_topic_interview", return_value=MOCK_TOPIC_INTERVIEW_RESULT):
            resp = client.post("/api/v1/analyses/technical-interview", json={
                "topic": "Algorithms",
                "context": "FAANG interview",
                "num_questions": 5,
            }, headers=auth_headers)
        assert resp.status_code == 201

    def test_topic_interview_parse_error_returns_502(self, client, auth_headers):
        with patch("app.api.v1.endpoints.analyses.interview_code.ai_service.prepare_topic_interview", return_value={"parse_error": "bad"}):
            resp = client.post("/api/v1/analyses/technical-interview", json={
                "topic": "Python",
            }, headers=auth_headers)
        assert resp.status_code == 502


# ── Coding Challenge ──────────────────────────────────────────────────────────

MOCK_CHALLENGE_RESULT = {
    "title": "Two Sum",
    "description": "Given an array of integers, return indices of two numbers that add up to target.",
    "examples": [{"input": "[2,7,11,15], target=9", "output": "[0,1]"}],
    "hints": ["Use a hash map."],
    "solution": "def two_sum(nums, target): ...",
    "_model": "mistral-small",
}


class TestCodingChallenge:
    def test_generate_challenge_success(self, client, auth_headers):
        with patch("app.api.v1.endpoints.analyses.interview_code.ai_service.generate_coding_challenge", return_value=MOCK_CHALLENGE_RESULT):
            resp = client.post("/api/v1/analyses/coding-challenge", json={
                "topic": "arrays",
                "difficulty": "easy",
            }, headers=auth_headers)
        assert resp.status_code == 201

    def test_generate_challenge_requires_auth(self, client):
        resp = client.post("/api/v1/analyses/coding-challenge", json={
            "topic": "graphs",
            "difficulty": "hard",
        })
        assert resp.status_code in (401, 403)

    def test_generate_challenge_parse_error_502(self, client, auth_headers):
        with patch("app.api.v1.endpoints.analyses.interview_code.ai_service.generate_coding_challenge", return_value={"parse_error": "bad"}):
            resp = client.post("/api/v1/analyses/coding-challenge", json={
                "topic": "trees",
                "difficulty": "medium",
            }, headers=auth_headers)
        assert resp.status_code == 502


# ── Run Code ──────────────────────────────────────────────────────────────────

MOCK_RUN_RESULT = {
    "stdout": "Hello, World!\n",
    "stderr": "",
    "exit_code": 0,
    "execution_time_ms": 42,
}


class TestRunCode:
    def test_run_python_success(self, client, auth_headers):
        with patch("app.api.v1.endpoints.analyses.interview_code.run_code", return_value=MOCK_RUN_RESULT):
            resp = client.post("/api/v1/analyses/run-code", json={
                "code": 'print("Hello, World!")',
                "language": "python",
            }, headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["stdout"] == "Hello, World!\n"
        assert resp.json()["exit_code"] == 0

    def test_run_code_requires_auth(self, client):
        resp = client.post("/api/v1/analyses/run-code", json={
            "code": "print('hi')",
            "language": "python",
        })
        assert resp.status_code in (401, 403)

    def test_run_code_with_stdin(self, client, auth_headers):
        with patch("app.api.v1.endpoints.analyses.interview_code.run_code", return_value={**MOCK_RUN_RESULT, "stdout": "42\n"}):
            resp = client.post("/api/v1/analyses/run-code", json={
                "code": "n = int(input()); print(n)",
                "language": "python",
                "stdin": "42",
            }, headers=auth_headers)
        assert resp.status_code == 200

    def test_run_code_error_exit(self, client, auth_headers):
        error_result = {"stdout": "", "stderr": "NameError: name 'x' is not defined", "exit_code": 1, "execution_time_ms": 10}
        with patch("app.api.v1.endpoints.analyses.interview_code.run_code", return_value=error_result):
            resp = client.post("/api/v1/analyses/run-code", json={
                "code": "print(x)",
                "language": "python",
            }, headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["exit_code"] == 1


# ── Evaluate Code ─────────────────────────────────────────────────────────────

MOCK_EVAL_RESULT = {
    "score": 90,
    "feedback": "Excellent solution with O(n) complexity.",
    "suggestions": ["Consider edge cases with empty input."],
    "_model": "mistral-small",
}


class TestEvaluateCode:
    def test_evaluate_success(self, client, auth_headers):
        with patch("app.api.v1.endpoints.analyses.interview_code.ai_service.evaluate_code_solution", return_value=MOCK_EVAL_RESULT):
            resp = client.post("/api/v1/analyses/evaluate-code", json={
                "problem_title": "Two Sum",
                "problem_description": "Find two numbers that add up to target.",
                "code": "def two_sum(nums, target): ...",
                "language": "python",
                "execution_result": {"stdout": "[0,1]", "exit_code": 0},
            }, headers=auth_headers)
        assert resp.status_code == 200
        assert "score" in resp.json()

    def test_evaluate_requires_auth(self, client):
        resp = client.post("/api/v1/analyses/evaluate-code", json={
            "problem_title": "X",
            "problem_description": "Do X.",
            "code": "pass",
            "language": "python",
            "execution_result": {},
        })
        assert resp.status_code in (401, 403)

    def test_evaluate_parse_error_returns_502(self, client, auth_headers):
        with patch("app.api.v1.endpoints.analyses.interview_code.ai_service.evaluate_code_solution", return_value={"parse_error": "bad"}):
            resp = client.post("/api/v1/analyses/evaluate-code", json={
                "problem_title": "X",
                "problem_description": "Do X.",
                "code": "pass",
                "language": "python",
                "execution_result": {},
            }, headers=auth_headers)
        assert resp.status_code == 502


# ── Evaluate Answer ───────────────────────────────────────────────────────────

MOCK_ANSWER_EVAL_RESULT = {
    "score": 80,
    "feedback": "Good answer, could be more specific.",
    "improved_answer": "A better version of your answer...",
    "_model": "mistral-small",
}


class TestEvaluateAnswer:
    def test_evaluate_success_no_doc(self, client, auth_headers):
        with patch("app.api.v1.endpoints.analyses.interview_code.ai_service.evaluate_interview_answer", return_value=MOCK_ANSWER_EVAL_RESULT):
            resp = client.post("/api/v1/analyses/evaluate-answer", json={
                "question": "Why do you want to work here?",
                "answer": "Because I love your product and mission.",
            }, headers=auth_headers)
        assert resp.status_code == 200
        assert "score" in resp.json()

    def test_evaluate_with_document_context(self, client, auth_headers, cv_doc):
        with patch("app.api.v1.endpoints.analyses.interview_code.ai_service.evaluate_interview_answer", return_value=MOCK_ANSWER_EVAL_RESULT), \
             patch("app.api.v1.endpoints.analyses.interview_code.extract_text_from_file", return_value="CV text context"):
            resp = client.post("/api/v1/analyses/evaluate-answer", json={
                "question": "Describe your experience.",
                "answer": "I have 5 years in backend.",
                "document_id": str(cv_doc.id),
            }, headers=auth_headers)
        assert resp.status_code == 200

    def test_evaluate_requires_auth(self, client):
        resp = client.post("/api/v1/analyses/evaluate-answer", json={
            "question": "Tell me about yourself.",
            "answer": "I am a developer.",
        })
        assert resp.status_code in (401, 403)

    def test_evaluate_parse_error_returns_502(self, client, auth_headers):
        with patch("app.api.v1.endpoints.analyses.interview_code.ai_service.evaluate_interview_answer", return_value={"parse_error": "bad"}):
            resp = client.post("/api/v1/analyses/evaluate-answer", json={
                "question": "Q?",
                "answer": "A.",
            }, headers=auth_headers)
        assert resp.status_code == 502


# ── Job Extraction ────────────────────────────────────────────────────────────

MOCK_EXTRACT_JOB_RESULT = {
    "job_title": "Backend Engineer",
    "company": "Stripe",
    "location": "Remote",
    "job_description": "Build reliable APIs.",
    "_model": "mistral-small",
}


class TestExtractJob:
    def test_extract_from_raw_text_success(self, client, auth_headers):
        with patch(
            "app.api.v1.endpoints.analyses.interview_code.ai_service.extract_job_from_text",
            return_value=MOCK_EXTRACT_JOB_RESULT,
        ) as mock_extract:
            resp = client.post(
                "/api/v1/analyses/extract-job",
                json={"raw_text": "Backend Engineer at Stripe. Build reliable APIs."},
                headers=auth_headers,
            )

        assert resp.status_code == 201
        assert resp.json()["job_title"] == "Backend Engineer"
        mock_extract.assert_called_once_with("Backend Engineer at Stripe. Build reliable APIs.")

    def test_extract_from_url_fetches_html(self, client, auth_headers):
        with patch(
            "app.api.v1.endpoints.analyses.interview_code._fetch_public_html",
            return_value="<html><body><nav>ignore</nav><main>Backend Engineer at Stripe</main></body></html>",
        ) as mock_fetch, patch(
            "app.api.v1.endpoints.analyses.interview_code.ai_service.extract_job_from_text",
            return_value=MOCK_EXTRACT_JOB_RESULT,
        ) as mock_extract:
            resp = client.post(
                "/api/v1/analyses/extract-job",
                json={"url": "https://jobs.example.com/backend-engineer"},
                headers=auth_headers,
            )

        assert resp.status_code == 201
        mock_fetch.assert_called_once_with("https://jobs.example.com/backend-engineer")
        assert "Backend Engineer at Stripe" in mock_extract.call_args.args[0]
        assert "ignore" not in mock_extract.call_args.args[0]

    def test_extract_requires_url_or_raw_text(self, client, auth_headers):
        resp = client.post("/api/v1/analyses/extract-job", json={}, headers=auth_headers)
        assert resp.status_code == 422


# ── LaTeX Export ──────────────────────────────────────────────────────────────

class TestLatexExport:
    def test_export_cover_letter_latex_success(self, client, auth_headers, cover_letter_analysis):
        resp = client.get(f"/api/v1/analyses/{cover_letter_analysis.id}/export/latex", headers=auth_headers)
        assert resp.status_code == 200
        assert "latex" in resp.headers["content-type"]
        assert "attachment" in resp.headers["content-disposition"]
        content = resp.content.decode("utf-8")
        assert "\\documentclass" in content
        assert "Dear Hiring Manager" in content

    def test_export_requires_auth(self, client, cover_letter_analysis):
        resp = client.get(f"/api/v1/analyses/{cover_letter_analysis.id}/export/latex")
        assert resp.status_code in (401, 403)

    def test_export_nonexistent_analysis_returns_404(self, client, auth_headers):
        resp = client.get(f"/api/v1/analyses/{uuid.uuid4()}/export/latex", headers=auth_headers)
        assert resp.status_code == 404

    def test_export_wrong_type_returns_400(self, client, auth_headers, cv_analysis_obj):
        """Cannot export a CV analysis (only COVER_LETTER) as LaTeX."""
        resp = client.get(f"/api/v1/analyses/{cv_analysis_obj.id}/export/latex", headers=auth_headers)
        assert resp.status_code == 400

    def test_export_cannot_access_other_users_analysis(self, client, cover_letter_analysis):
        resp_other = client.post("/api/v1/auth/register", json={
            "email": "latex_other@example.com",
            "password": "OtherPass123!",
            "full_name": "LaTeX Thief",
        })
        login = client.post("/api/v1/auth/login", json={"email": "latex_other@example.com", "password": "OtherPass123!"})
        other_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        resp = client.get(f"/api/v1/analyses/{cover_letter_analysis.id}/export/latex", headers=other_headers)
        assert resp.status_code == 404

    def test_latex_content_escapes_special_chars(self, client, auth_headers, db, test_user, cv_doc):
        """Special LaTeX chars in the cover letter should be escaped."""
        tricky_analysis = Analysis(
            user_id=test_user.id,
            document_id=cv_doc.id,
            analysis_type=AnalysisType.COVER_LETTER,
            result={"cover_letter": "Pay: $100 & benefits 80% — job#1"},
            model_used="mistral-small",
        )
        db.add(tricky_analysis)
        db.flush()

        resp = client.get(f"/api/v1/analyses/{tricky_analysis.id}/export/latex", headers=auth_headers)
        assert resp.status_code == 200
        content = resp.content.decode("utf-8")
        # Unescaped dollar and ampersand would break LaTeX
        assert "\\$" in content
        assert "\\&" in content
        assert "\\%" in content
