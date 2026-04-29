from fastapi import APIRouter
from app.api.v1.endpoints import auth, users, documents, analyses, applications, cv_builder, interview_reports

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(documents.router, prefix="/documents", tags=["Documents"])
api_router.include_router(analyses.router, prefix="/analyses", tags=["AI Analyses"])
api_router.include_router(applications.router, prefix="/applications", tags=["Applications"])
api_router.include_router(cv_builder.router, prefix="/cv-builder", tags=["CV Builder"])
api_router.include_router(interview_reports.router, prefix="/interview-reports", tags=["Interview Reports"])
