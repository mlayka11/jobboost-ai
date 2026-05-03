"""
Shared fixtures for the test suite.

Uses the real PostgreSQL (same DATABASE_URL) but wraps every test in a
savepoint that is rolled back afterwards — so the DB stays clean between tests.

Global mocks are set up to prevent actual external service calls (email, AI API, etc.).
"""
import os
import pytest
from unittest.mock import patch, MagicMock
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Set test env vars before importing app modules
os.environ.setdefault("SECRET_KEY", "test-secret-key-at-least-32-characters-long")
os.environ.setdefault("MISTRAL_API_KEY", "test-key")
os.environ["REDIS_URL"] = ""
os.environ.setdefault(
    "DATABASE_URL",
    os.environ.get(
        "TEST_DATABASE_URL",
        os.environ.get("DATABASE_URL", "postgresql://jobboost_user:password@db:5432/jobboost_db"),
    ),
)
os.environ.setdefault("ENVIRONMENT", "test")

from app.core.config import settings
from app.core.database import Base, get_db
from app.core.security import hash_password
from app.main import app
from app.models.user import User


@pytest.fixture(scope="session")
def engine():
    _engine = create_engine(settings.DATABASE_URL)
    alembic_cfg = Config("alembic.ini")
    command.upgrade(alembic_cfg, "head")
    # Create any metadata-only objects if a test database is partially initialized.
    Base.metadata.create_all(bind=_engine)
    yield _engine
    _engine.dispose()


@pytest.fixture
def db(engine):
    """Provide a DB session that rolls back after each test."""
    connection = engine.connect()
    transaction = connection.begin()
    Session = sessionmaker(bind=connection)
    session = Session()

    yield session

    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def disable_rate_limits():
    """Disable all SlowAPI rate limiting during tests by making every hit pass."""
    with patch("limits.strategies.FixedWindowRateLimiter.hit", return_value=True), \
         patch("limits.strategies.MovingWindowRateLimiter.hit", return_value=True):
        yield


@pytest.fixture(autouse=True)
def mock_external_services():
    """
    Mock external services (email, AI API) globally to prevent actual calls during tests.
    This fixture is automatically used for all tests (autouse=True).
    """
    # Mock email service
    with patch("app.services.email_service.send_password_reset_email", return_value=False):
        # Mock main Mistral AI service functions to prevent actual API calls
        with patch("app.services.ai_service.analyze_cv", return_value={"analysis": "mocked"}), \
             patch("app.services.ai_service.generate_cover_letter", return_value={"letter": "mocked"}), \
             patch("app.services.ai_service.prepare_interview", return_value={"questions": []}), \
             patch("app.services.ai_service.match_cv_to_job", return_value={"match": "mocked"}), \
             patch("app.services.ai_service.generate_cold_email", return_value={"email": "mocked"}), \
             patch("app.services.ai_service.ats_scan", return_value={"score": 0}):
            yield


@pytest.fixture
def client(db, disable_rate_limits):
    """TestClient with DB dependency overridden to the test session.
    Applies disable_rate_limits by default for most tests.
    """
    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def test_user(db) -> User:
    user = User(
        email="testuser@example.com",
        hashed_password=hash_password("TestPass123!"),
        full_name="Test User",
    )
    db.add(user)
    db.flush()
    return user


@pytest.fixture
def auth_headers(client, test_user) -> dict:
    resp = client.post("/api/v1/auth/login", json={
        "email": "testuser@example.com",
        "password": "TestPass123!",
    })
    assert resp.status_code == 200, f"Login failed: {resp.text}"
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}
