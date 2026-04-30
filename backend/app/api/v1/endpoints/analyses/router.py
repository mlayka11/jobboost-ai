from fastapi import APIRouter

from . import cv_analyses, history, interview_code

router = APIRouter()

# POST endpoints first — no path conflicts with GET endpoints
router.include_router(cv_analyses.router)
router.include_router(interview_code.router)

# GET endpoints last — history.router registers static paths before /{analysis_id}
# so /skill-gaps, /cv-score-history, /, /count, and /{id}/export/latex are
# resolved before the catch-all /{analysis_id}.
router.include_router(history.router)
