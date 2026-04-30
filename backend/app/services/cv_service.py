"""
CV generation service — compatibility shim.
Imports from the focused sub-modules so existing callers need no changes.
  cv_docx_service  →  DOCX generation (python-docx)
  cv_pdf_service   →  PDF generation (reportlab)
"""

from .cv_docx_service import generate_cv_docx as generate_cv_docx  # noqa: F401
from .cv_pdf_service import generate_cv_pdf as generate_cv_pdf  # noqa: F401

__all__ = ["generate_cv_docx", "generate_cv_pdf"]
