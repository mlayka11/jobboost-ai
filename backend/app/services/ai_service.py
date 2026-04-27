"""
AI service powered by Mistral AI (free tier).
Free model: mistral-small-latest
All prompts instruct the model to return JSON, which we validate before storing.
"""

import json
import logging
from typing import Any

from fastapi import HTTPException, status
from mistralai import Mistral, SDKError

from app.core.config import settings

logger = logging.getLogger(__name__)

MODEL = "mistral-small-latest"  # free on Mistral AI


def _get_client() -> Mistral:
    return Mistral(api_key=settings.MISTRAL_API_KEY)


def _chat(system_prompt: str, user_message: str, max_tokens: int = 2048) -> str:
    client = _get_client()
    try:
        response = client.chat.complete(
            model=MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message},
            ],
            max_tokens=max_tokens,
            temperature=0.4,
        )
        return response.choices[0].message.content or ""
    except SDKError as e:
        status_code = getattr(e, "status_code", None)
        if status_code == 429:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="AI rate limit reached. Please wait a moment and try again.",
            )
        logger.error("Mistral API error (status=%s): %s", status_code, e)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI service temporarily unavailable. Please try again in a few seconds.",
        )
    except Exception as e:
        logger.error("Unexpected AI service error: %s", e)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI service temporarily unavailable. Please try again in a few seconds.",
        )


def _parse_json_response(raw: str) -> dict:
    """Extract JSON from model response, even if wrapped in markdown code fences."""
    raw = raw.strip()
    if raw.startswith("```"):
        lines = raw.split("\n")
        raw = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])
    try:
        return json.loads(raw)
    except json.JSONDecodeError as e:
        logger.error("Failed to parse AI JSON response: %s", e)
        return {"raw_response": raw, "parse_error": "Could not parse structured response"}


# ─────────────────────────────────────────────
# CV Analysis
# ─────────────────────────────────────────────

CV_ANALYSIS_SYSTEM = """
You are an expert recruiter and career coach. Analyze the provided CV and return ONLY a valid JSON object
with the following structure (no extra text, no markdown outside the JSON):
{
  "overall_score": <integer 0-100>,
  "summary": "<2-3 sentence summary>",
  "strengths": ["<strength 1>", ...],
  "weaknesses": ["<weakness 1>", ...],
  "structure": {
    "score": <integer 0-100>,
    "feedback": "<feedback>"
  },
  "clarity": {
    "score": <integer 0-100>,
    "feedback": "<feedback>"
  },
  "keywords": {
    "found": ["<keyword>", ...],
    "missing": ["<keyword>", ...]
  },
  "action_items": ["<specific improvement>", ...]
}
"""


def analyze_cv(cv_text: str, job_description: str | None = None) -> dict[str, Any]:
    context = f"\n\nJob Description (for context):\n{job_description}" if job_description else ""
    message = f"CV Content:\n{cv_text}{context}"
    raw = _chat(CV_ANALYSIS_SYSTEM, message, max_tokens=1500)
    return {**_parse_json_response(raw), "_model": MODEL}


# ─────────────────────────────────────────────
# Cover Letter Generation
# ─────────────────────────────────────────────

COVER_LETTER_SYSTEM = """
You are an expert career coach specializing in writing compelling cover letters.
Based on the CV and job description provided, generate a tailored cover letter.
Return ONLY a valid JSON object with this structure:
{
  "cover_letter": "<full cover letter text with \\n for line breaks>",
  "key_points_highlighted": ["<point 1>", ...],
  "tone_used": "<tone description>"
}
"""


def generate_cover_letter(cv_text: str, job_description: str, tone: str = "professional") -> dict[str, Any]:
    message = (
        f"Tone requested: {tone}\n\n"
        f"CV Content:\n{cv_text}\n\n"
        f"Job Description:\n{job_description}"
    )
    raw = _chat(COVER_LETTER_SYSTEM, message, max_tokens=2000)
    return {**_parse_json_response(raw), "_model": MODEL}


# ─────────────────────────────────────────────
# Interview Preparation
# ─────────────────────────────────────────────

INTERVIEW_PREP_SYSTEM = """
You are an expert interview coach. Based on the CV and job description, generate interview preparation material.
Return ONLY a valid JSON object with this structure:
{
  "questions": [
    {
      "question": "<interview question>",
      "category": "<behavioral|technical|situational|motivational>",
      "tip": "<brief tip on how to answer>",
      "sample_answer_structure": "<STAR structure hint or key points>"
    }
  ],
  "general_tips": ["<tip 1>", ...],
  "topics_to_prepare": ["<topic 1>", ...]
}
"""


def prepare_interview(cv_text: str, job_description: str, num_questions: int = 10) -> dict[str, Any]:
    message = (
        f"Generate exactly {num_questions} interview questions.\n\n"
        f"CV Content:\n{cv_text}\n\n"
        f"Job Description:\n{job_description}"
    )
    raw = _chat(INTERVIEW_PREP_SYSTEM, message, max_tokens=3000)
    return {**_parse_json_response(raw), "_model": MODEL}


# ─────────────────────────────────────────────
# CV / Job Match Scoring
# ─────────────────────────────────────────────

CV_MATCH_SYSTEM = """
You are an ATS (Applicant Tracking System) expert. Score how well the CV matches the job description.
Return ONLY a valid JSON object with this structure:
{
  "match_score": <integer 0-100>,
  "verdict": "<Strong Match|Good Match|Partial Match|Weak Match>",
  "matched_skills": ["<skill>", ...],
  "missing_skills": ["<skill>", ...],
  "matched_experience": ["<experience point>", ...],
  "gaps": ["<gap>", ...],
  "recommendations": ["<recommendation>", ...]
}
"""


def match_cv_to_job(cv_text: str, job_description: str) -> dict[str, Any]:
    message = f"CV Content:\n{cv_text}\n\nJob Description:\n{job_description}"
    raw = _chat(CV_MATCH_SYSTEM, message, max_tokens=1500)
    return {**_parse_json_response(raw), "_model": MODEL}


# ─────────────────────────────────────────────
# Interview Answer Evaluation
# ─────────────────────────────────────────────

ANSWER_EVAL_SYSTEM = """
You are an expert interview coach evaluating a candidate's answer to an interview question.
Be constructive and specific. Return ONLY a valid JSON object with this structure:
{
  "score": <integer 0-100>,
  "feedback": "<2-3 sentence overall assessment>",
  "strengths": ["<what was done well>", ...],
  "improvements": ["<specific thing to improve>", ...],
  "improved_answer_hint": "<one paragraph showing a stronger answer structure>"
}
"""


def evaluate_interview_answer(question: str, answer: str, context: str = "") -> dict[str, Any]:
    ctx = f"\n\nContext (from CV / job description):\n{context}" if context else ""
    message = f"Interview Question: {question}\n\nCandidate's Answer: {answer}{ctx}"
    raw = _chat(ANSWER_EVAL_SYSTEM, message, max_tokens=800)
    return {**_parse_json_response(raw), "_model": MODEL}
