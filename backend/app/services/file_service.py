"""
Secure file upload handling.
- Only PDF and DOCX accepted
- Files are stored with UUID names (no user-controlled filenames on disk)
- Size limit enforced
- MIME type validated against actual file magic bytes (not just extension)
- Path traversal impossible (we control the full stored path)
"""

import logging
import uuid
from pathlib import Path

import PyPDF2
import docx
from fastapi import HTTPException, UploadFile, status

from app.core.config import settings
from app.models.document import DocumentType

logger = logging.getLogger(__name__)

ALLOWED_MIME_TYPES = {
    "application/pdf": ".pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    "text/x-tex": ".tex",
    "application/x-tex": ".tex",
    "text/plain": ".tex",
}

# Magic bytes for file type verification (defence against MIME spoofing)
MAGIC_BYTES = {
    b"%PDF": "application/pdf",
    b"PK\x03\x04": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}

MAX_TEXT_CHARS = 20_000  # prevent prompt injection via huge documents


def _detect_mime_from_magic(header: bytes) -> str | None:
    for magic, mime in MAGIC_BYTES.items():
        if header.startswith(magic):
            return mime
    return None


def _get_subdir(document_type: DocumentType) -> str:
    return "cvs" if document_type == DocumentType.CV else "letters"


def validate_and_save_file(
    file: UploadFile,
    document_type: DocumentType,
) -> tuple[str, str, int, str]:
    """
    Validates and saves the uploaded file securely.
    Returns: (original_filename, stored_filename, file_size, mime_type)
    Magic bytes are the authoritative source of truth — declared MIME type is advisory only.
    This allows DOCX uploads from Windows browsers that send application/octet-stream.
    """
    # 1. Read file content first so we can validate magic bytes
    content = file.file.read()
    file_size = len(content)

    # 2. Enforce size limit
    if file_size > settings.max_file_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Maximum size: {settings.MAX_FILE_SIZE_MB}MB",
        )

    if file_size == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Empty file not allowed")

    # 3. Detect MIME from magic bytes — this is the authoritative check for binary files
    actual_mime = _detect_mime_from_magic(content[:8])
    extension = None

    if actual_mime and actual_mime in ALLOWED_MIME_TYPES:
        extension = ALLOWED_MIME_TYPES[actual_mime]
    else:
        # Fallback for plain text files (.tex) without magic bytes
        filename_lower = (file.filename or "").lower()
        if filename_lower.endswith(".tex"):
            try:
                # Ensure it's valid text
                content.decode("utf-8")
                actual_mime = "text/x-tex"
                extension = ".tex"
            except UnicodeDecodeError:
                pass

    if not extension:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File type not allowed. Accepted: PDF, DOCX, TEX",
        )

    # 4. Build safe stored filename (never use user-supplied filename on disk)
    stored_filename = f"{uuid.uuid4()}{extension}"

    # 5. Resolve safe storage path (no path traversal possible)
    subdir = _get_subdir(document_type)
    storage_dir = (settings.upload_path / subdir).resolve()
    storage_dir.mkdir(parents=True, exist_ok=True)

    dest_path = (storage_dir / stored_filename).resolve()
    if not str(dest_path).startswith(str(storage_dir)):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid file path")

    dest_path.write_bytes(content)
    logger.info("File saved: %s (%d bytes)", stored_filename, file_size)

    # Sanitize original filename (strip path components)
    safe_original = Path(file.filename or "upload").name[:255]

    return safe_original, stored_filename, file_size, actual_mime


def extract_text_from_file(document_type: DocumentType, stored_filename: str) -> str:
    """Extract plain text from a stored PDF or DOCX file."""
    subdir = _get_subdir(document_type)
    file_path = (settings.upload_path / subdir / stored_filename).resolve()

    if not file_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document file not found")

    # Verify path is inside upload dir (belt-and-suspenders)
    expected_dir = (settings.upload_path / subdir).resolve()
    if not str(file_path).startswith(str(expected_dir)):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    try:
        if stored_filename.endswith(".pdf"):
            return _extract_pdf_text(file_path)
        elif stored_filename.endswith(".docx"):
            return _extract_docx_text(file_path)
        elif stored_filename.endswith(".tex"):
            return _extract_tex_text(file_path)
        else:
            raise ValueError("Unsupported extension")
    except Exception as e:
        logger.error("Text extraction failed for %s: %s", stored_filename, e)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract text from document",
        )


def _extract_pdf_text(path: Path) -> str:
    text_parts = []
    with open(path, "rb") as f:
        reader = PyPDF2.PdfReader(f)
        for page in reader.pages:
            text_parts.append(page.extract_text() or "")
    text = "\n".join(text_parts)
    return text[:MAX_TEXT_CHARS]


def _extract_docx_text(path: Path) -> str:
    doc = docx.Document(str(path))
    text = "\n".join(para.text for para in doc.paragraphs)
    return text[:MAX_TEXT_CHARS]


def _extract_tex_text(path: Path) -> str:
    text = path.read_text(encoding="utf-8", errors="ignore")
    return text[:MAX_TEXT_CHARS]


def delete_file(document_type: DocumentType, stored_filename: str) -> None:
    subdir = _get_subdir(document_type)
    file_path = (settings.upload_path / subdir / stored_filename).resolve()
    expected_dir = (settings.upload_path / subdir).resolve()
    if str(file_path).startswith(str(expected_dir)) and file_path.exists():
        file_path.unlink()
