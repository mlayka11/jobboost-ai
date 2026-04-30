# Contributing to JobBoost AI

## Prerequisites

- Docker and Docker Compose
- Node.js 20+ (frontend only, for IDE tooling)
- Python 3.12+ (backend only, for IDE tooling)

## Quick Start

```bash
# Start all services (Postgres + backend + frontend)
docker compose up --build

# Frontend: http://localhost:5173
# Backend API: http://localhost:8000
# API docs: http://localhost:8000/docs
```

## Running Tests

### Frontend

```bash
cd frontend
npm ci
npm run test          # watch mode
npm run test -- --run # single pass
```

### Backend

```bash
cd backend
pip install -r requirements.txt
export DATABASE_URL="postgresql://user:pass@localhost:5432/db"
export SECRET_KEY="local-dev-secret-key-32-chars-min"
export MISTRAL_API_KEY="your-key"
pytest                # runs with --cov=app by default (see pytest.ini)
```

The backend test suite requires a running Postgres instance. Use the dev compose file to spin one up:

```bash
docker compose -f docker-compose.dev.yml up postgres -d
```

## Code Style

- **Backend**: PEP 8, enforced by `ruff`. No bare `except`.
- **Frontend**: ESLint + Prettier defaults shipped in the repo. Run `npm run lint`.
- **No comments** unless the *why* is non-obvious (hidden constraint, workaround for a specific bug).
- **No half-finished implementations.** If a feature isn't done, don't merge it.

## Project Structure

```
backend/
  app/
    api/v1/endpoints/   # Route handlers (split into sub-packages for large modules)
    core/               # Config, DB, rate limiter singleton
    models/             # SQLAlchemy models
    services/           # Business logic (cv_docx_service, cv_pdf_service, …)
frontend/
  src/
    api/                # Axios wrappers per resource
    components/         # Shared UI (Button, Skeleton, …)
    hooks/              # TanStack Query hooks extracted from pages
    pages/              # Page components + co-located .components.tsx / .steps.tsx splits
    store/              # Zustand auth store
```

## Pull Request Checklist

- [ ] `npm run test -- --run` passes (frontend)
- [ ] `pytest` passes with coverage ≥ 60% (backend)
- [ ] `npm run build` produces no TypeScript errors
- [ ] No secrets committed (`.env`, credentials)
- [ ] One focused concern per PR — avoid bundling unrelated changes
