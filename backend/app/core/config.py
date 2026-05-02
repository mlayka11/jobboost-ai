from pydantic_settings import BaseSettings
from pydantic import field_validator
from pathlib import Path
import secrets


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str

    # JWT
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Mistral
    MISTRAL_API_KEY: str

    # App
    ENVIRONMENT: str = "development"
    ALLOWED_ORIGINS: str = "http://localhost:5173"
    APP_URL: str = "http://localhost:5173"
    MAX_FILE_SIZE_MB: int = 5
    UPLOAD_DIR: str = "uploads"

    # Redis — optional. Leave empty to disable AI response caching.
    REDIS_URL: str = ""

    # S3-compatible storage — optional. When set, files are stored in S3 instead of local disk.
    # Compatible with AWS S3, Cloudflare R2, and MinIO.
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_BUCKET_NAME: str = ""
    AWS_REGION: str = "us-east-1"
    AWS_ENDPOINT_URL: str = ""  # leave empty for AWS; set for R2/MinIO

    # Sentry — optional. Leave empty to disable.
    SENTRY_DSN: str = ""

    # Email (SMTP) — optional. If not set, reset links are logged only.
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = "noreply@jobboost.ai"
    SMTP_TLS: bool = True

    @field_validator("SECRET_KEY")
    @classmethod
    def secret_key_must_be_strong(cls, v: str) -> str:
        if len(v) < 32:
            raise ValueError("SECRET_KEY must be at least 32 characters long")
        return v

    @property
    def s3_enabled(self) -> bool:
        return bool(self.AWS_ACCESS_KEY_ID and self.AWS_SECRET_ACCESS_KEY and self.AWS_BUCKET_NAME)

    @property
    def allowed_origins_list(self) -> list[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",")]

    @property
    def max_file_size_bytes(self) -> int:
        return self.MAX_FILE_SIZE_MB * 1024 * 1024

    @property
    def upload_path(self) -> Path:
        return Path(self.UPLOAD_DIR)

    class Config:
        env_file = (".env", "../.env")  # backend/ puis racine du projet
        case_sensitive = True
        extra = "ignore"


settings = Settings()
