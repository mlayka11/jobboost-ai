"""
AI service powered by Mistral AI (free tier).
Free model: mistral-small-latest
All prompts instruct the model to return JSON, which we validate before storing.
"""

import json
import logging
import time
from typing import Any

from fastapi import HTTPException, status
from mistralai import Mistral, SDKError
from pydantic import BaseModel, ValidationError

from app.core.config import settings
from app.services.cache_service import get_cached, make_cache_key, set_cached
from app.services.ai_contracts import (
    ATSScanContract,
    AnswerEvalContract,
    CVAnalysisContract,
    CVMatchContract,
    CVOptimizeContract,
    CodeEvalContract,
    CodingChallengeContract,
    ColdEmailContract,
    CoverLetterContract,
    ExtractedJobContract,
    FollowupEmailContract,
    InterviewPrepContract,
    LinkedInOptimizeContract,
    OfferCompareContract,
)

logger = logging.getLogger(__name__)

MODEL = "mistral-small-latest"  # free on Mistral AI
PROMPT_VERSION = "2026-05-04.1"

# Max chars for user-supplied free-text fields sent to the LLM
_MAX_CV_CHARS = 15_000
_MAX_TEXT_CHARS = 5_000
_MAX_SHORT_CHARS = 500


def _sanitize(text: str, max_chars: int = _MAX_TEXT_CHARS) -> str:
    """Strip null bytes and cap length. Keeps a clear boundary so injection attempts
    stay inside the labelled section of the prompt and cannot override the system role."""
    return text.replace("\x00", "").strip()[:max_chars]


LANGUAGE_NAMES = {
    "en": "English", "fr": "French", "es": "Spanish",
    "de": "German", "ar": "Arabic", "pt": "Portuguese", "it": "Italian",
}


def _lang_instruction(code: str) -> str:
    """Returns language instruction to append to user message. Empty for English."""
    if code == "en":
        return ""
    name = LANGUAGE_NAMES.get(code, "English")
    return (
        f"\n\nCRITICAL: Write ALL user-facing text values in {name} "
        f"(summaries, feedback, cover letter body, questions, tips, labels, bullets, etc.). "
        f"JSON keys must stay in English. Only string values shown to users should be in {name}."
    )


_RETRY_DELAYS = [1, 3]  # seconds between attempts; 3 total attempts


def _get_client() -> Mistral:
    return Mistral(api_key=settings.MISTRAL_API_KEY)


def _chat(system_prompt: str, user_message: str, max_tokens: int = 2048) -> str:
    client = _get_client()
    last_error: Exception | None = None

    for attempt, delay in enumerate([0] + _RETRY_DELAYS):
        if delay:
            time.sleep(delay)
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
                last_error = e
                logger.warning("Mistral rate limit on attempt %d, retrying...", attempt + 1)
                continue  # always retry on 429
            logger.error("Mistral API error (status=%s): %s", status_code, e)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="AI service temporarily unavailable. Please try again in a few seconds.",
            )
        except Exception as e:
            last_error = e
            logger.warning("AI service error on attempt %d: %s", attempt + 1, e)
            continue  # retry on transient errors

    if last_error is not None and getattr(last_error, "status_code", None) == 429:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="AI rate limit reached. Please wait a moment and try again.",
        )
    logger.error("AI service failed after %d attempts: %s", len(_RETRY_DELAYS) + 1, last_error)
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


def _validate_response(parsed: dict, contract: type[BaseModel]) -> dict[str, Any]:
    if "parse_error" in parsed:
        return parsed
    try:
        validated = contract.model_validate(parsed)
    except ValidationError as exc:
        logger.error(
            "AI contract validation failed for %s: %s",
            contract.__name__,
            exc.errors(),
        )
        return {
            "raw_response": parsed,
            "parse_error": "AI response did not match the expected schema",
        }
    return {
        **validated.model_dump(mode="json"),
        "_model": MODEL,
        "_prompt_version": PROMPT_VERSION,
    }


def _chat_json(
    system_prompt: str,
    user_message: str,
    contract: type[BaseModel],
    max_tokens: int = 2048,
) -> dict[str, Any]:
    raw = _chat(system_prompt, user_message, max_tokens=max_tokens)
    return _validate_response(_parse_json_response(raw), contract)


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


def analyze_cv(cv_text: str, job_description: str | None = None, output_language: str = "en") -> dict[str, Any]:
    cv_text = _sanitize(cv_text, _MAX_CV_CHARS)
    jd = _sanitize(job_description, _MAX_TEXT_CHARS) if job_description else None
    key = make_cache_key("cv_analysis", cv=cv_text, jd=jd, lang=output_language)
    if cached := get_cached(key):
        return cached
    context = f"\n\nJob Description (for context):\n{jd}" if jd else ""
    message = f"CV Content:\n{cv_text}{context}{_lang_instruction(output_language)}"
    result = _chat_json(CV_ANALYSIS_SYSTEM, message, CVAnalysisContract, max_tokens=1500)
    if "parse_error" not in result:
        set_cached(key, result)
    return result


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


def generate_cover_letter(cv_text: str, job_description: str, tone: str = "professional", output_language: str = "en") -> dict[str, Any]:
    cv_text = _sanitize(cv_text, _MAX_CV_CHARS)
    jd = _sanitize(job_description, _MAX_TEXT_CHARS)
    key = make_cache_key("cover_letter", cv=cv_text, jd=jd, tone=tone, lang=output_language)
    if cached := get_cached(key):
        return cached
    message = (
        f"Tone requested: {tone}\n\n"
        f"CV Content:\n{cv_text}\n\n"
        f"Job Description:\n{jd}"
        f"{_lang_instruction(output_language)}"
    )
    result = _chat_json(COVER_LETTER_SYSTEM, message, CoverLetterContract, max_tokens=2000)
    if "parse_error" not in result:
        set_cached(key, result)
    return result


# ─────────────────────────────────────────────
# Interview Preparation
# ─────────────────────────────────────────────

INTERVIEW_PREP_SYSTEM = """
You are a senior software engineer and expert interview coach conducting a technical interview.
Based on the CV and job description, generate interview preparation material.
Prioritize TECHNICAL questions: algorithms, data structures, system design, language-specific knowledge,
architecture decisions, and problem-solving. Mix in a few behavioral questions only if relevant.
Return ONLY a valid JSON object with this structure:
{
  "questions": [
    {
      "question": "<interview question>",
      "category": "<algorithms|data_structures|system_design|language_specific|problem_solving|behavioral>",
      "tip": "<what the interviewer is really testing for>",
      "sample_answer_structure": "<key concepts or points to cover>"
    }
  ],
  "general_tips": ["<tip 1>", ...],
  "topics_to_prepare": ["<topic 1>", ...]
}
"""


def prepare_interview(cv_text: str, job_description: str, num_questions: int = 10, output_language: str = "en") -> dict[str, Any]:
    cv_text = _sanitize(cv_text, _MAX_CV_CHARS)
    jd = _sanitize(job_description, _MAX_TEXT_CHARS)
    key = make_cache_key("interview_prep", cv=cv_text, jd=jd, n=num_questions, lang=output_language)
    if cached := get_cached(key):
        return cached
    message = (
        f"Generate exactly {num_questions} interview questions, at least 70% technical.\n\n"
        f"CV Content:\n{cv_text}\n\n"
        f"Job Description:\n{jd}"
        f"{_lang_instruction(output_language)}"
    )
    result = _chat_json(INTERVIEW_PREP_SYSTEM, message, InterviewPrepContract, max_tokens=3000)
    if "parse_error" not in result:
        set_cached(key, result)
    return result


TOPIC_INTERVIEW_SYSTEM = """
You are a senior software engineer conducting a focused technical interview.
The candidate has chosen a specific technology, language, or job position to be tested on.
Generate deep, realistic technical interview questions strictly about that topic.
Cover: core concepts, common pitfalls, best practices, algorithms & data structures if relevant,
system design considerations, and one or two tricky edge-case questions.
Return ONLY valid JSON:
{
  "questions": [
    {
      "question": "<technical question>",
      "category": "<algorithms|data_structures|system_design|language_specific|problem_solving|best_practices>",
      "tip": "<what a strong answer must include>",
      "sample_answer_structure": "<key concepts or approach to cover>"
    }
  ],
  "general_tips": ["<tip>"],
  "topics_to_prepare": ["<sub-topic>"]
}
"""


def prepare_topic_interview(topic: str, context: str | None, num_questions: int = 10, output_language: str = "en") -> dict[str, Any]:
    safe_topic = _sanitize(topic, _MAX_SHORT_CHARS)
    safe_ctx = _sanitize(context, _MAX_TEXT_CHARS) if context else None
    key = make_cache_key("topic_interview", topic=safe_topic, ctx=safe_ctx, n=num_questions, lang=output_language)
    if cached := get_cached(key):
        return cached
    ctx = f"\n\nAdditional context (job description / level):\n{safe_ctx}" if safe_ctx else ""
    message = f"Topic / Technology / Position: {safe_topic}\nGenerate exactly {num_questions} questions.{ctx}{_lang_instruction(output_language)}"
    result = _chat_json(TOPIC_INTERVIEW_SYSTEM, message, InterviewPrepContract, max_tokens=3000)
    if "parse_error" not in result:
        set_cached(key, result)
    return result


# ─────────────────────────────────────────────
# Coding Challenge Generation
# ─────────────────────────────────────────────

CODING_CHALLENGE_SYSTEM = """
You are a senior software engineer creating a LeetCode-style coding challenge.
Based on the candidate's CV and job description, generate a relevant algorithmic problem.
Make the problem realistic and related to the role's tech stack or common CS fundamentals.
Return ONLY a valid JSON object — no markdown, no extra text:
{
  "title": "<problem title>",
  "difficulty": "<Easy|Medium|Hard>",
  "description": "<full problem description with context>",
  "examples": [
    {"input": "<example input>", "output": "<expected output>", "explanation": "<why>"}
  ],
  "constraints": ["<constraint>"],
  "hints": ["<progressive hint 1>", "<progressive hint 2>"],
  "expected_topics": ["<data structure or algorithm>"],
  "starter_code": {
    "python": "<starter function stub in Python>",
    "javascript": "<starter function stub in JavaScript>",
    "java": "<starter class+method in Java>",
    "cpp": "<starter function in C++>"
  },
  "test_cases": [
    {"input": "<raw stdin-style input>", "expected_output": "<expected stdout>"}
  ]
}
"""


def generate_coding_challenge(topic: str, difficulty: str = "medium") -> dict[str, Any]:
    safe_topic = _sanitize(topic, _MAX_SHORT_CHARS)
    key = make_cache_key("coding_challenge", topic=safe_topic, difficulty=difficulty)
    if cached := get_cached(key):
        return cached
    message = (
        f"Difficulty level: {difficulty}\n\n"
        f"Topic / Data Structure / Algorithm: {safe_topic}\n\n"
        f"Generate a focused problem testing the candidate's understanding of {safe_topic}. "
        f"The problem should be a realistic algorithmic challenge at the {difficulty} level."
    )
    result = _chat_json(CODING_CHALLENGE_SYSTEM, message, CodingChallengeContract, max_tokens=2500)
    if "parse_error" not in result:
        set_cached(key, result)
    return result


# ─────────────────────────────────────────────
# Code Solution Evaluation
# ─────────────────────────────────────────────

CODE_EVAL_SYSTEM = """
You are a senior software engineer reviewing a candidate's solution to a coding challenge.
Evaluate for correctness, time/space complexity, code quality, and edge case handling.
Return ONLY a valid JSON object:
{
  "score": <integer 0-100>,
  "verdict": "<Correct|Partially Correct|Incorrect>",
  "time_complexity": "<O(?) with explanation>",
  "space_complexity": "<O(?) with explanation>",
  "feedback": "<2-3 sentence overall assessment>",
  "strengths": ["<what was done well>"],
  "issues": ["<specific issue found>"],
  "optimal_approach": "<description of the optimal solution approach>",
  "improved_code_hint": "<the key change or algorithm to make it optimal>"
}
"""


def evaluate_code_solution(
    problem_title: str,
    problem_description: str,
    code: str,
    language: str,
    execution_result: dict | None = None,
) -> dict[str, Any]:
    exec_ctx = ""
    if execution_result:
        exec_ctx = (
            f"\n\nExecution results:\n"
            f"- stdout: {execution_result.get('stdout', '')[:500]}\n"
            f"- stderr: {execution_result.get('stderr', '')[:300]}\n"
            f"- exit code: {execution_result.get('code', 'unknown')}"
        )
    message = (
        f"Problem: {problem_title}\n\n"
        f"Description:\n{problem_description}\n\n"
        f"Candidate's {language} solution:\n```{language}\n{code}\n```{exec_ctx}"
    )
    return _chat_json(CODE_EVAL_SYSTEM, message, CodeEvalContract, max_tokens=1000)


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


def match_cv_to_job(cv_text: str, job_description: str, output_language: str = "en") -> dict[str, Any]:
    cv_text = _sanitize(cv_text, _MAX_CV_CHARS)
    jd = _sanitize(job_description, _MAX_TEXT_CHARS)
    key = make_cache_key("cv_match", cv=cv_text, jd=jd, lang=output_language)
    if cached := get_cached(key):
        return cached
    message = f"CV Content:\n{cv_text}\n\nJob Description:\n{jd}{_lang_instruction(output_language)}"
    result = _chat_json(CV_MATCH_SYSTEM, message, CVMatchContract, max_tokens=1500)
    if "parse_error" not in result:
        set_cached(key, result)
    return result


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


def evaluate_interview_answer(question: str, answer: str, context: str = "", output_language: str = "en") -> dict[str, Any]:
    safe_ctx = _sanitize(context, _MAX_CV_CHARS) if context else ""
    ctx = f"\n\nContext (from CV / job description):\n{safe_ctx}" if safe_ctx else ""
    message = f"Interview Question: {_sanitize(question, _MAX_SHORT_CHARS)}\n\nCandidate's Answer: {_sanitize(answer, _MAX_TEXT_CHARS)}{ctx}{_lang_instruction(output_language)}"
    return _chat_json(ANSWER_EVAL_SYSTEM, message, AnswerEvalContract, max_tokens=800)


# ─────────────────────────────────────────────
# CV Builder — AI Optimization
# ─────────────────────────────────────────────

CV_OPTIMIZE_SYSTEM = """
You are an expert CV writer and career coach. Optimize the raw CV data provided by the user.

Rules:
- For each experience entry: rewrite the "description" into 3-5 bullet points starting with strong
  action verbs (e.g., "Developed", "Led", "Reduced", "Increased", "Designed", "Implemented").
  Store these as a "bullets" array. Only enhance phrasing — never invent facts.
- For the summary: write a compelling 2-3 sentence professional pitch tailored to the target job.
- Skills: keep as-is but remove duplicates and fix capitalization.
- All other fields (education, certifications, projects): keep factually unchanged, only fix phrasing.

Return ONLY a valid JSON object with this exact structure — no markdown, no extra text:
{
  "full_name": "<string>",
  "email": "<string>",
  "phone": "<string or null>",
  "location": "<string or null>",
  "linkedin": "<string or null>",
  "github": "<string or null>",
  "website": "<string or null>",
  "summary": "<optimized 2-3 sentence summary>",
  "experience": [
    {
      "company": "<string>",
      "position": "<string>",
      "start_date": "<string>",
      "end_date": "<string or null>",
      "location": "<string or null>",
      "description": "<original description>",
      "bullets": ["<bullet 1>", "<bullet 2>", "<bullet 3>"]
    }
  ],
  "education": [ { "institution": "<string>", "degree": "<string>", "field": "<string or null>", "start_date": "<string>", "end_date": "<string or null>", "gpa": "<string or null>", "location": "<string or null>" } ],
  "skills": ["<skill>"],
  "languages": [ { "language": "<string>", "level": "<string>" } ],
  "projects": [ { "name": "<string>", "description": "<string>", "technologies": ["<string>"], "url": "<string or null>" } ],
  "certifications": [ { "name": "<string>", "issuer": "<string>", "date": "<string or null>" } ]
}
"""


# ─────────────────────────────────────────────
# Cold Email Generation
# ─────────────────────────────────────────────

COLD_EMAIL_SYSTEM = """
You are an expert career coach and copywriter specializing in cold outreach emails for job seekers.
Generate a concise, personalized cold email from the candidate to a recruiter or hiring manager.
Make it direct, human, and compelling — under 200 words. Never use clichés like "I hope this finds you well".
Return ONLY a valid JSON object:
{
  "subject": "<compelling email subject line>",
  "email_body": "<full email body with \\n for line breaks, under 200 words>",
  "key_hooks": ["<what makes this email stand out>"],
  "follow_up_tip": "<one practical tip for a follow-up if no reply within 5 days>"
}
"""


def generate_cold_email(cv_text: str, job_description: str, output_language: str = "en") -> dict[str, Any]:
    cv_text = _sanitize(cv_text, _MAX_CV_CHARS)
    jd = _sanitize(job_description, _MAX_TEXT_CHARS)
    key = make_cache_key("cold_email", cv=cv_text, jd=jd, lang=output_language)
    if cached := get_cached(key):
        return cached
    message = (
        f"CV Content:\n{cv_text}\n\n"
        f"Target Job / Company Description:\n{jd}"
        f"{_lang_instruction(output_language)}"
    )
    result = _chat_json(COLD_EMAIL_SYSTEM, message, ColdEmailContract, max_tokens=1000)
    if "parse_error" not in result:
        set_cached(key, result)
    return result


# ─────────────────────────────────────────────
# Job Description Extraction from Raw HTML/Text
# ─────────────────────────────────────────────

JOB_EXTRACT_SYSTEM = """
You are a job description parser. Given raw text scraped from a job posting web page,
extract the clean, structured job description. Remove navigation menus, footers, ads, cookie notices,
and any unrelated content. Return ONLY a valid JSON object:
{
  "job_title": "<extracted job title or null>",
  "company": "<company name or null>",
  "location": "<location or null>",
  "job_description": "<clean job description text, preserving key requirements and responsibilities, under 3000 chars>"
}
"""


def extract_job_from_text(raw_text: str) -> dict[str, Any]:
    safe = _sanitize(raw_text, 8000)
    return _chat_json(JOB_EXTRACT_SYSTEM, f"Raw page text:\n{safe}", ExtractedJobContract, max_tokens=1200)


def optimize_cv_data(data: dict, target_job: str | None = None, output_language: str = "en") -> dict[str, Any]:
    job_ctx = f"\n\nTarget job/role for tailoring: {target_job}" if target_job else ""
    message = (
        f"Raw CV data:\n{json.dumps(data, ensure_ascii=False)}"
        f"{job_ctx}"
        f"{_lang_instruction(output_language)}"
    )
    return _chat_json(CV_OPTIMIZE_SYSTEM, message, CVOptimizeContract, max_tokens=3500)


# ─────────────────────────────────────────────
# ATS Scanner
# ─────────────────────────────────────────────

ATS_SCAN_SYSTEM = """
You are an ATS (Applicant Tracking System) simulator. Given a CV and a job description, perform a
detailed keyword-level scan exactly as an ATS would. Return ONLY a valid JSON object:
{
  "ats_score": <integer 0-100>,
  "verdict": "<Pass|Borderline|Fail>",
  "matched_keywords": [{"keyword": "<string>", "occurrences": <int>, "importance": "<high|medium|low>"}],
  "missing_keywords": [{"keyword": "<string>", "importance": "<high|medium|low>", "suggestion": "<where to add it>"}],
  "formatting_flags": ["<flag>"],
  "section_scores": {
    "contact": <0-100>,
    "summary": <0-100>,
    "experience": <0-100>,
    "education": <0-100>,
    "skills": <0-100>
  },
  "quick_wins": ["<specific 1-line fix>"],
  "summary": "<2-sentence overall assessment>"
}
"""


def ats_scan(cv_text: str, job_description: str, output_language: str = "en") -> dict[str, Any]:
    cv_text = _sanitize(cv_text, _MAX_CV_CHARS)
    jd = _sanitize(job_description, _MAX_TEXT_CHARS)
    key = make_cache_key("ats_scan", cv=cv_text, jd=jd, lang=output_language)
    if cached := get_cached(key):
        return cached
    message = f"CV Content:\n{cv_text}\n\nJob Description:\n{jd}{_lang_instruction(output_language)}"
    result = _chat_json(ATS_SCAN_SYSTEM, message, ATSScanContract, max_tokens=1800)
    if "parse_error" not in result:
        set_cached(key, result)
    return result


# ─────────────────────────────────────────────
# Follow-up Email
# ─────────────────────────────────────────────

FOLLOWUP_EMAIL_SYSTEM = """
You are an expert career coach writing a professional follow-up email for a job application.
The email should be brief (under 120 words), polite, and reiterate interest without being pushy.
Return ONLY a valid JSON object:
{
  "subject": "<email subject line>",
  "email_body": "<full email body with \\n for line breaks, under 120 words>",
  "tone_note": "<one sentence on the tone chosen and why>"
}
"""


def generate_followup_email(
    company_name: str,
    job_title: str,
    days_since_applied: int,
    notes: str | None = None,
    output_language: str = "en",
) -> dict[str, Any]:
    safe_company = _sanitize(company_name, _MAX_SHORT_CHARS)
    safe_title = _sanitize(job_title, _MAX_SHORT_CHARS)
    safe_notes = _sanitize(notes, _MAX_TEXT_CHARS) if notes else ""
    notes_ctx = f"\nApplication notes: {safe_notes}" if safe_notes else ""
    message = (
        f"Company: {safe_company}\n"
        f"Position: {safe_title}\n"
        f"Days since applying: {days_since_applied}{notes_ctx}"
        f"{_lang_instruction(output_language)}"
    )
    return _chat_json(FOLLOWUP_EMAIL_SYSTEM, message, FollowupEmailContract, max_tokens=600)


# ─────────────────────────────────────────────
# Offer Comparison
# ─────────────────────────────────────────────

OFFER_COMPARE_SYSTEM = """
You are a career coach helping a candidate compare multiple job offers objectively.
Analyse each offer across compensation, growth, work-life balance, culture, and alignment with
stated priorities. Return ONLY a valid JSON object:
{
  "recommendation": "<name of the recommended offer>",
  "reasoning": "<2-3 sentence explanation>",
  "offers": [
    {
      "name": "<offer name>",
      "scores": {
        "compensation": <0-100>,
        "growth": <0-100>,
        "work_life_balance": <0-100>,
        "culture": <0-100>,
        "priorities_match": <0-100>
      },
      "overall_score": <0-100>,
      "pros": ["<pro>"],
      "cons": ["<con>"],
      "red_flags": ["<red flag if any>"]
    }
  ],
  "negotiation_tips": ["<tip per offer if applicable>"]
}
"""


def compare_offers(offers: list[dict], priorities: list[str], output_language: str = "en") -> dict[str, Any]:
    safe_priorities = [_sanitize(p, _MAX_SHORT_CHARS) for p in priorities[:5]]
    message = (
        f"Candidate priorities: {', '.join(safe_priorities) if safe_priorities else 'not specified'}\n\n"
        f"Offers:\n{json.dumps(offers, ensure_ascii=False)}"
        f"{_lang_instruction(output_language)}"
    )
    return _chat_json(OFFER_COMPARE_SYSTEM, message, OfferCompareContract, max_tokens=2000)


# ─────────────────────────────────────────────
# LinkedIn Profile Optimizer
# ─────────────────────────────────────────────

LINKEDIN_OPTIMIZE_SYSTEM = """
You are a LinkedIn profile expert and career coach. Analyze the provided LinkedIn profile sections
and return specific, actionable improvements to maximize profile visibility and recruiter appeal.
Return ONLY a valid JSON object:
{
  "overall_score": <0-100>,
  "headline_rewrite": "<an improved headline under 120 chars>",
  "summary_rewrite": "<an improved About section under 2000 chars, first-person, keyword-rich>",
  "section_scores": {
    "headline": <0-100>,
    "summary": <0-100>,
    "experience": <0-100>,
    "skills": <0-100>
  },
  "missing_sections": ["<section missing from profile>"],
  "keyword_gaps": ["<keyword to add for target role>"],
  "quick_wins": ["<specific 1-line improvement>"],
  "ssr_tips": ["<LinkedIn SEO / Social Selling Index tip>"]
}
"""


def optimize_linkedin(linkedin_text: str, target_role: str | None = None, output_language: str = "en") -> dict[str, Any]:
    safe_text = _sanitize(linkedin_text, _MAX_CV_CHARS)
    safe_role = _sanitize(target_role, _MAX_SHORT_CHARS) if target_role else None
    key = make_cache_key("linkedin_optimize", text=safe_text, role=safe_role, lang=output_language)
    if cached := get_cached(key):
        return cached
    role_ctx = f"\n\nTarget role: {safe_role}" if safe_role else ""
    message = f"LinkedIn Profile:\n{safe_text}{role_ctx}{_lang_instruction(output_language)}"
    result = _chat_json(LINKEDIN_OPTIMIZE_SYSTEM, message, LinkedInOptimizeContract, max_tokens=2000)
    if "parse_error" not in result:
        set_cached(key, result)
    return result
