# Contributing to JobBoost AI

## Prerequisites

- Docker and Docker Compose
- Node.js 20+ (frontend only, for IDE tooling)
- Python 3.12+ (backend only, for IDE tooling)

## Quick Start

```bash
# Start all services (Postgres + Redis + backend + frontend)
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build -d

# Apply migrations
docker compose exec backend alembic upgrade head

# Frontend: http://localhost:5173
# Backend API: http://localhost:8001
# API docs: http://localhost:8001/docs
```

## Running Tests

### Frontend — unit tests

```bash
cd frontend
npm ci
npm run test          # watch mode
npm run test -- --run # single pass
```

### Frontend — E2E (Playwright)

```bash
cd frontend
npx playwright install --with-deps   # first time only
npm run test:e2e        # headless
npm run test:e2e:ui     # Playwright UI mode
```

E2E tests live in `frontend/e2e/` and cover auth flow, Kanban application creation, and file upload.

### Backend

```bash
# Via Docker (recommended — uses the real Postgres container)
docker compose exec -e ENVIRONMENT=test backend pytest tests/ -v
docker compose exec -e ENVIRONMENT=test backend pytest tests/ --cov=app --cov-report=term-missing

# Locally (requires a running Postgres)
cd backend
pip install -r requirements.txt
export TEST_DATABASE_URL="postgresql://user:pass@localhost:5432/jobboost_test"
export SECRET_KEY="local-dev-secret-key-32-chars-min"
export MISTRAL_API_KEY="your-key"
pytest
```

The backend test suite uses real Postgres and rolls back every transaction automatically — no mocking of the database layer. Prefer `TEST_DATABASE_URL` locally so test setup cannot accidentally point at a development database.

## Code Style

- **Backend**: PEP 8, enforced by `ruff`. No bare `except`. Type annotations on all public functions.
- **Frontend**: ESLint + Prettier defaults. Run `npm run lint`. TypeScript strict mode — no `any` unless absolutely necessary.
- **No comments** unless the *why* is non-obvious (hidden constraint, workaround for a specific bug, non-obvious invariant).
- **No half-finished implementations.** If a feature isn't done, don't merge it.

## Project Structure

```
backend/
  app/
    api/v1/endpoints/   # Route handlers — split into sub-packages for large modules
    core/               # Config, DB session, rate limiter, security helpers
    models/             # SQLAlchemy ORM models
    schemas/            # Pydantic request / response schemas
    services/           # Business logic (ai_service, file_service, code_service, …)
  alembic/versions/     # Numbered migrations (0001 → current)
  tests/                # pytest suite — one file per endpoint group

extension/              # Chrome MV3 browser extension
  manifest.json         # MV3 manifest (permissions: storage, activeTab, scripting)
  popup.html / popup.js # Auth + job extraction UI
  icons/                # PNG icons (16 / 48 / 128 px) — not committed, add manually

frontend/
  src/
    api/                # Axios wrappers per resource (one file per backend router)
    components/         # Shared UI (Button, Skeleton, Badge, ScoreRing, …)
    hooks/              # TanStack Query hooks extracted from pages
    pages/              # Page components + co-located .components.tsx / .steps.tsx
    e2e/                # Playwright end-to-end tests
    locales/            # en.json and fr.json — add keys to both when adding UI strings
    store/              # Zustand auth store
```

## Adding a New AI Feature

The typical flow for a new AI-powered tool:

1. **Backend service** — add a new function in `backend/app/services/ai_service.py` with a clear system prompt and JSON schema definition. Use `_chat()` for the Mistral call — retries and error handling are built in.

2. **Backend schema** — add request and result Pydantic models in `backend/app/schemas/analysis.py`.

3. **Backend endpoint** — add a route in the appropriate file under `backend/app/api/v1/endpoints/analyses/`. Register new `AnalysisType` enum values in `backend/app/models/analysis.py` and create a migration with `alembic revision --autogenerate`.

4. **Frontend API client** — add the corresponding function to `frontend/src/api/analyses.ts`.

5. **Frontend types** — add the result interface to `frontend/src/types/index.ts`.

6. **Frontend page** — create a new page in `frontend/src/pages/`. Add the route in `App.tsx` and a nav item in `Navbar.tsx`. Add translation keys to both `locales/en.json` and `locales/fr.json`. Add a link card to `AnalysePage.tsx` (More AI Tools section) and to `DashboardPage.tsx` (quick actions).

7. **Landing page** — add a feature card in `LandingPage.sections.tsx` (`Features` array) and a marquee chip.

## Adding a Database Migration

```bash
# Inside the backend container
docker compose exec backend alembic revision --autogenerate -m "describe your change"
docker compose exec backend alembic upgrade head
```

Review the generated file in `backend/alembic/versions/` before committing — autogenerate isn't always perfect for complex changes.

## Browser Extension Development

The extension in `extension/` uses Manifest V3.

1. Create 16 / 48 / 128 px PNG icons and place them in `extension/icons/`.
2. Load the unpacked extension in Chrome (`chrome://extensions/` → Developer Mode → Load unpacked).
3. The popup calls `POST /api/v1/analyses/extract-job` — update the API URL field to point to your local backend.
4. For production, add your deployed API URL to `host_permissions` in `manifest.json`.

## Pull Request Checklist

- [ ] `npm run test -- --run` passes (frontend unit tests)
- [ ] `npm run test:e2e` passes or new E2E tests added for the feature (frontend)
- [ ] `pytest` passes with coverage ≥ 60% (backend)
- [ ] `npm run build` produces no TypeScript errors
- [ ] New translation keys added to both `en.json` and `fr.json`
- [ ] New AI analysis types registered in `AnalysisType` enum and migration created
- [ ] No secrets committed (`.env`, credentials, API keys)
- [ ] One focused concern per PR — avoid bundling unrelated changes
