"""
Basic smoke tests for the backend.
These tests verify the app can be imported and that the FastAPI
plumbing is in place, without requiring a real database connection.
"""


def test_settings_load():
    """Verify that settings load correctly from environment variables."""
    from app.core.config import settings
    assert settings.SECRET_KEY is not None
    assert settings.MISTRAL_API_KEY is not None
    assert settings.DATABASE_URL is not None


def test_app_can_be_imported():
    """Verify the FastAPI app object can be created without crashing."""
    from app.main import app
    assert app is not None
    assert app.title == "JobBoost AI API"


def test_app_has_api_routes():
    """Verify the core API routes are registered."""
    from app.main import app
    routes = [r.path for r in app.routes]
    assert any("/api/v1" in r for r in routes), (
        f"Expected /api/v1 routes, found: {routes}"
    )


def test_app_has_health_endpoint():
    """Verify the /health endpoint is registered."""
    from app.main import app
    routes = [r.path for r in app.routes]
    assert "/health" in routes, f"Expected /health route, found: {routes}"
