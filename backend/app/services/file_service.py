"""
Secure file upload handling with optional S3-compatible storage.
- Only PDF, DOCX, and TEX accepted
- Files stored with UUID names (no user-controlled filenames)
- Size limit enforced
- MIME type validated against actual file magic bytes
- When AWS_ACCESS_KEY_ID/SECRET/BUCKET are set: files go to S3 (or R2/MinIO)
- Otherwise: files stored on local disk under UPLOAD_DIR
"""

import io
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

MAGIC_BYTES = {
    b"%PDF": "application/pdf",
    b"PK\x03\x04": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}

MAX_TEXT_CHARS = 20_000


# ─── S3 helpers ───────────────────────────────────────────────────────────────

def _s3_client():
    import boto3
    kwargs = {
        "aws_access_key_id": settings.AWS_ACCESS_KEY_ID,
        "aws_secret_access_key": settings.AWS_SECRET_ACCESS_KEY,
        "region_name": settings.AWS_REGION,
    }
    if settings.AWS_ENDPOINT_URL:
        kwargs["endpoint_url"] = settings.AWS_ENDPOINT_URL
    return boto3.client("s3", **kwargs)


def _s3_key(subdir: str, filename: str) -> str:
    return f"{subdir}/{filename}"


def _save_bytes(content: bytes, subdir: str, filename: str) -> None:
    if settings.s3_enabled:
        _s3_client().put_object(
            Bucket=settings.AWS_BUCKET_NAME,
            Key=_s3_key(subdir, filename),
            Body=content,
        )
        logger.info("File saved to S3: %s/%s (%d bytes)", subdir, filename, len(content))
    else:
        storage_dir = (settings.upload_path / subdir).resolve()
        storage_dir.mkdir(parents=True, exist_ok=True)
        dest = (storage_dir / filename).resolve()
        if not str(dest).startswith(str(storage_dir)):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid file path")
        dest.write_bytes(content)
        logger.info("File saved locally: %s (%d bytes)", filename, len(content))


def _read_bytes(subdir: str, filename: str) -> bytes:
    if settings.s3_enabled:
        try:
            obj = _s3_client().get_object(
                Bucket=settings.AWS_BUCKET_NAME,
                Key=_s3_key(subdir, filename),
            )
            return obj["Body"].read()
        except Exception as e:
            logger.error("S3 get_object failed for %s/%s: %s", subdir, filename, e)
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document file not found")
    else:
        file_path = (settings.upload_path / subdir / filename).resolve()
        expected_dir = (settings.upload_path / subdir).resolve()
        if not str(file_path).startswith(str(expected_dir)):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        if not file_path.exists():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document file not found")
        return file_path.read_bytes()


def _delete_bytes(subdir: str, filename: str) -> None:
    if settings.s3_enabled:
        try:
            _s3_client().delete_object(
                Bucket=settings.AWS_BUCKET_NAME,
                Key=_s3_key(subdir, filename),
            )
        except Exception as e:
            logger.warning("S3 delete failed for %s/%s: %s", subdir, filename, e)
    else:
        file_path = (settings.upload_path / subdir / filename).resolve()
        expected_dir = (settings.upload_path / subdir).resolve()
        if str(file_path).startswith(str(expected_dir)) and file_path.exists():
            file_path.unlink()


# ─── Validation helpers ────────────────────────────────────────────────────────

def _detect_mime_from_magic(header: bytes) -> str | None:
    for magic, mime in MAGIC_BYTES.items():
        if header.startswith(magic):
            return mime
    return None


def _get_subdir(document_type: DocumentType) -> str:
    return "cvs" if document_type == DocumentType.CV else "letters"


def _validate_content_parseable(content: bytes, extension: str) -> None:
    """Reject password-protected or structurally corrupt files before saving."""
    try:
        if extension == ".pdf":
            reader = PyPDF2.PdfReader(io.BytesIO(content))
            if reader.is_encrypted:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Password-protected PDFs are not supported. Please remove the password first.",
                )
        elif extension == ".docx":
            docx.Document(io.BytesIO(content))
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not read document content. Ensure the file is not corrupted.",
        )


# ─── Public API ───────────────────────────────────────────────────────────────

def validate_and_save_file(
    file: UploadFile,
    document_type: DocumentType,
) -> tuple[str, str, int, str]:
    """
    Validates and saves the uploaded file securely.
    Returns: (original_filename, stored_filename, file_size, mime_type)
    Magic bytes are the authoritative source of truth — declared MIME type is advisory only.
    """
    content = file.file.read()
    file_size = len(content)

    if file_size > settings.max_file_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Maximum size: {settings.MAX_FILE_SIZE_MB}MB",
        )
    if file_size == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Empty file not allowed")

    actual_mime = _detect_mime_from_magic(content[:8])
    extension = None

    if actual_mime and actual_mime in ALLOWED_MIME_TYPES:
        extension = ALLOWED_MIME_TYPES[actual_mime]
    else:
        filename_lower = (file.filename or "").lower()
        if filename_lower.endswith(".tex"):
            try:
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

    _validate_content_parseable(content, extension)

    stored_filename = f"{uuid.uuid4()}{extension}"
    subdir = _get_subdir(document_type)
    _save_bytes(content, subdir, stored_filename)

    safe_original = Path(file.filename or "upload").name[:255]
    return safe_original, stored_filename, file_size, actual_mime


def extract_text_from_file(document_type: DocumentType, stored_filename: str) -> str:
    """Extract plain text from a stored PDF, DOCX, or TEX file."""
    subdir = _get_subdir(document_type)
    content = _read_bytes(subdir, stored_filename)

    try:
        if stored_filename.endswith(".pdf"):
            return _extract_pdf_text_from_bytes(content)
        elif stored_filename.endswith(".docx"):
            return _extract_docx_text_from_bytes(content)
        elif stored_filename.endswith(".tex"):
            return content.decode("utf-8", errors="ignore")[:MAX_TEXT_CHARS]
        else:
            raise ValueError("Unsupported extension")
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Text extraction failed for %s: %s", stored_filename, e)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract text from document",
        )


def delete_file(document_type: DocumentType, stored_filename: str) -> None:
    subdir = _get_subdir(document_type)
    _delete_bytes(subdir, stored_filename)


# ─── Text extraction ──────────────────────────────────────────────────────────

def _extract_pdf_text_from_bytes(content: bytes) -> str:
    text_parts = []
    reader = PyPDF2.PdfReader(io.BytesIO(content))
    for page in reader.pages:
        text_parts.append(page.extract_text() or "")
    return "\n".join(text_parts)[:MAX_TEXT_CHARS]


def _extract_docx_text_from_bytes(content: bytes) -> str:
    doc = docx.Document(io.BytesIO(content))
    return "\n".join(para.text for para in doc.paragraphs)[:MAX_TEXT_CHARS]
