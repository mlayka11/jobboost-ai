# JobBoost AI

An AI-powered job application assistant platform built as part of the SMART academic project.

---

## Features

| Feature | Description |
|---|---|
| **CV Builder** | 5-step wizard to build a professional CV from scratch — AI-optimised, exportable as PDF or DOCX |
| **CV Analysis** | Score 0–100 with strengths, weaknesses, keyword gaps, and action items |
| **CV Score History** | Dashboard chart tracking your CV score improvements over time |
| **Cover Letter Generator** | Tailored cover letter from your CV + job description in seconds |
| **Job Match Score** | ATS-style compatibility score between your CV and a job posting |
| **Job URL Extraction** | Paste any job posting URL — AI extracts the description automatically (SSRF-protected) |
| **Cold Email Generator** | AI-crafted cold outreach email from your CV and a target job/company description |
| **Interview Preparation** | Personalised questions with tips and answer structure hints |
| **Mock Interview** | Live Q&A with AI-evaluated answers and per-question coaching |
| **Skill Gap Tracker** | Aggregates missing skills across all your job-match analyses — ranked by frequency |
| **Application Tracker** | Kanban pipeline: Saved → Applied → Phone Screen → Interview → Offer, with follow-up reminder dates |
| **Interview Reports** | Community-driven interview experience sharing — search by company or position, post anonymously |
| **Public Interview Feed** | Browse community interview reports without an account at `/interviews` |
| **Analysis History** | Paginated, filterable history of every past AI result |
| **Document Manager** | Upload and manage CVs and cover letters (PDF or DOCX, max 5 MB) |
| **Command Palette** | ⌘K / Ctrl+K quick-navigate to any page from anywhere in the app |
| **Multi-language Output** | All AI results available in 7 languages (EN, FR, ES, DE, AR, PT, IT) |
| **Export / Print** | Print any analysis result directly from the browser |
| **Password Reset** | Email-based reset flow (SMTP-configurable, dev mode shows link in UI) |
| **Delete Account** | Permanent account + data deletion with confirmation |
| **Bilingual UI** | Full English and French support (react-i18next) |
| **Mobile-Responsive** | Hamburger nav on small screens, full sidebar on desktop |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | FastAPI 0.115 · Python 3.12 |
| Frontend | React 18 · Vite · TypeScript · TailwindCSS |
| Database | PostgreSQL 16 · SQLAlchemy 2 · Alembic |
| Cache | Redis 7 — AI response cache (TTL 1 h, LRU eviction, optional) |
| Auth | JWT (30-min access + 7-day silent refresh) · bcrypt |
| AI | Mistral AI (`mistral-small-latest`) |
| State | Zustand (auth) · TanStack Query (server cache) |
| Animations | Framer Motion |
| PDF / DOCX | reportlab · python-docx |
| HTML scraping | httpx · BeautifulSoup4 · lxml |
| Rate limiting | SlowAPI — 5/min AI · 10/min uploads · 200/min global |
| Email | SMTP (configurable) — falls back to dev-mode URL logging |
| Observability | Prometheus metrics (`/metrics`) · JSON structured logging (production) |
| Containerisation | Docker · Docker Compose |
| Testing | pytest · Vitest · React Testing Library |
| Code quality | pre-commit — ruff · ruff-format · mypy · prettier |

---

## Architecture

```
Browser
  │
  ▼
┌─────────────────────┐     ┌──────────────────────────────┐
│  React + Vite       │────▶│  FastAPI (Python 3.12)       │
│  Port 5173 (dev)    │     │  Port 8000 (internal)        │
│  Port 80  (prod)    │     │                              │
└─────────────────────┘     │  /api/v1/auth                │
                            │  /api/v1/users               │
       Axios + JWT          │  /api/v1/documents           │
       interceptor          │  /api/v1/analyses            │
       (silent refresh)     │  /api/v1/applications        │
                            │  /api/v1/cv-builder          │
                            │  /api/v1/interview-reports   │
                            │  /metrics  (Prometheus)      │
                            └──────────┬───────────────────┘
                                       │
          ┌────────────────────────────┼──────────────────────┐
          ▼                            ▼                       ▼
   PostgreSQL 16               Mistral AI API           Local uploads/
   (SQLAlchemy 2)              (REST over TLS)          (PDF / DOCX)
          │
          ▼
      Redis 7
   (AI response cache)
   TTL 1 h · LRU eviction
```

---

## Project Structure

```
PLD-SMART/
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/     # auth, users, documents, analyses, applications, cv_builder, interview_reports
│   │   ├── core/                 # config, database, security
│   │   ├── models/               # SQLAlchemy ORM (User, Document, Analysis, Application, SavedCV, InterviewReport)
│   │   ├── schemas/              # Pydantic request / response schemas
│   │   └── services/             # ai_service, cv_service, file_service, email_service, cache_service
│   ├── alembic/versions/         # DB migrations (0001 → 0007)
│   ├── tests/                    # pytest suite (auth, users, analyses, documents, applications, …)
│   └── requirements.txt
├── .pre-commit-config.yaml       # ruff · ruff-format · mypy · prettier
├── frontend/
│   └── src/
│       ├── api/                  # Axios clients (analyses, cvBuilder, documents, applications, interviewReports, …)
│       ├── components/           # Layout, Navbar, CommandPalette, ErrorBoundary, UI primitives
│       ├── locales/              # en.json, fr.json
│       ├── pages/                # All page components
│       │   ├── LandingPage.tsx           # Unauthenticated marketing page
│       │   ├── PublicInterviewsPage.tsx  # Public interview feed (no auth)
│       │   ├── SkillGapsPage.tsx         # Skill gap tracker
│       │   ├── DashboardPage.tsx         # Dashboard + CV score history chart
│       │   ├── AnalysePage.tsx           # AI tools (CV, cover letter, cold email, job URL extract, …)
│       │   ├── ApplicationsPage.tsx      # Kanban tracker with follow-up reminders
│       │   └── …
│       └── store/                # Zustand auth store
├── docker-compose.yml            # Base compose file
├── docker-compose.dev.yml        # Development overrides (hot reload)
├── docker-compose.prod.yml       # Production overrides
└── .env.example
```

---

## Getting Started

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- A [Mistral AI](https://console.mistral.ai/) API key (free tier works)

### 1 — Clone

```bash
git clone https://github.com/HamzaElKa/PLD-SMART.git
cd PLD-SMART
```

### 2 — Configure environment

```bash
cp .env.example .env
```

Open `.env` and fill in the required values (marked **required** below).

### 3 — Start in development mode

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build -d
```

| Service | URL |
|---|---|
| Frontend (Vite HMR) | http://localhost:5173 |
| Backend API | http://localhost:8001 |
| Swagger UI | http://localhost:8001/docs |
| ReDoc | http://localhost:8001/redoc |

### 4 — Apply database migrations

```bash
docker compose exec backend alembic upgrade head
```

### One-liner (rebuild + run + migrate)

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build -d && docker compose exec backend alembic upgrade head
```

---

## Environment Variables

Copy `.env.example` to `.env` and set the values below.

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | ✅ | — | PostgreSQL connection string |
| `SECRET_KEY` | ✅ | — | JWT signing key — min 32 characters, random |
| `MISTRAL_API_KEY` | ✅ | — | Mistral AI API key |
| `POSTGRES_DB` | ✅ | `jobboost_db` | PostgreSQL database name |
| `POSTGRES_USER` | ✅ | `jobboost_user` | PostgreSQL user |
| `POSTGRES_PASSWORD` | ✅ | — | PostgreSQL password |
| `ENVIRONMENT` | | `development` | `development` or `production` |
| `ALLOWED_ORIGINS` | | `http://localhost:5173` | Comma-separated CORS origins |
| `APP_URL` | | `http://localhost:5173` | Base URL for reset-password links |
| `MAX_FILE_SIZE_MB` | | `5` | Maximum upload size in MB |
| `ALGORITHM` | | `HS256` | JWT algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | | `30` | Access token lifetime |
| `REFRESH_TOKEN_EXPIRE_DAYS` | | `7` | Refresh token lifetime |
| `SMTP_HOST` | | `""` | SMTP server hostname (e.g. `smtp.gmail.com`) |
| `SMTP_PORT` | | `587` | SMTP port |
| `SMTP_USER` | | `""` | SMTP login username |
| `SMTP_PASSWORD` | | `""` | SMTP login password |
| `SMTP_FROM` | | `noreply@jobboost.ai` | Sender address |
| `SMTP_TLS` | | `true` | Enable STARTTLS |
| `REDIS_URL` | | `""` | Redis connection string — enables AI response caching when set |

> **Email:** If `SMTP_HOST` / `SMTP_USER` are empty, password-reset links are only logged to the backend console and shown in the UI (dev mode). Set the SMTP variables to enable real email delivery.

> **Redis caching:** When `REDIS_URL` is not set, the app runs normally with every AI call going directly to Mistral. With Redis enabled, identical requests (same CV, same job description, same language) are served from cache (TTL 1 hour), dramatically reducing Mistral API usage. When running via docker-compose, `REDIS_URL` is set automatically to `redis://redis:6379/0`.

### Gmail example

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASSWORD=your_app_password   # use an App Password, not your account password
SMTP_FROM=you@gmail.com
SMTP_TLS=true
```

---

## Observability

### Prometheus metrics

The backend exposes a `/metrics` endpoint in Prometheus text format. Scrape it with a Prometheus server or `curl`:

```bash
curl http://localhost:8001/metrics
```

Key metrics automatically collected by `prometheus-fastapi-instrumentator`:

| Metric | Description |
|---|---|
| `http_requests_total` | Request count by method, path, and status code |
| `http_request_duration_seconds` | Response time histogram |
| `http_requests_in_progress` | In-flight requests gauge |

### Structured logging

In `ENVIRONMENT=production`, the backend emits JSON log lines (via `python-json-logger`):

```json
{"asctime": "2026-05-02T10:00:00", "name": "app.services.ai_service", "levelname": "INFO", "message": "Redis cache connected at redis://redis:6379/0"}
```

In development, logs are plain text for readability.

---

## Code Quality

### Pre-commit hooks

Install hooks once after cloning:

```bash
pip install pre-commit
pre-commit install
```

Hooks run automatically on every `git commit`:

| Hook | What it checks |
|---|---|
| `ruff` | Linting + auto-fix for backend Python |
| `ruff-format` | Code formatting for backend Python |
| `mypy` | Static type checking for backend (`app/` only) |
| `prettier` | Formatting for frontend TS/TSX/CSS/JSON |
| `trailing-whitespace` | No trailing whitespace |
| `detect-private-key` | No secrets accidentally committed |

Run manually on all files:

```bash
pre-commit run --all-files
```

---

## Running Tests

### Backend

Tests run against the real PostgreSQL container and roll back every transaction automatically.

```bash
# Run the full suite
docker compose exec backend pytest tests/ -v

# Run a specific file
docker compose exec backend pytest tests/test_auth.py -v

# With coverage
docker compose exec backend pytest tests/ --cov=app --cov-report=term-missing
```

### Frontend

```bash
cd frontend
npm test            # run once (CI mode)
npm run test:watch  # watch mode
```

Backend test files:

| File | What it covers |
|---|---|
| `tests/test_main.py` | App import, routes registered, health endpoint |
| `tests/test_auth.py` | Register, login, refresh, forgot/reset password, full flow |
| `tests/test_users.py` | Profile CRUD, stats, change password, delete account |
| `tests/test_analyses.py` | List, count, filter, get by ID, ownership isolation, mocked AI calls |
| `tests/test_documents.py` | List, upload (mocked file ops), delete, ownership isolation |
| `tests/test_cv_builder.py` | Auth guards, optimize (success + AI error), export PDF/DOCX, saved CV CRUD, ownership isolation |
| `tests/test_interview_reports.py` | Auth guards, create (all difficulties/outcomes, validation), search by company/job, pagination, delete (own/other user/not found) |
| `tests/test_analyses_advanced.py` | Cover letter, interview prep, job match, technical interview, run-code, evaluate-code, evaluate-answer, LaTeX export |
| `tests/test_applications.py` | List, create, update, delete applications with status filtering and ownership isolation |
| `tests/test_services.py` | AI service internals: `_lang_instruction`, `_parse_json_response`, `_chat`, `analyze_cv` |

---

## API Reference

Full interactive docs at `/docs` (Swagger UI) or `/redoc`.

### Auth — `/api/v1/auth`

| Method | Path | Rate limit | Description |
|---|---|---|---|
| `POST` | `/register` | 5/min | Create account |
| `POST` | `/login` | 10/min | Get access + refresh tokens |
| `POST` | `/refresh` | 20/min | Silently rotate tokens |
| `GET` | `/me` | — | Get current user |
| `POST` | `/forgot-password` | 3/min | Request password reset email |
| `POST` | `/reset-password` | 5/min | Reset password with token |

### Users — `/api/v1/users`

| Method | Path | Description |
|---|---|---|
| `GET` | `/me` | Get profile |
| `PATCH` | `/me` | Update name / job title / bio |
| `POST` | `/me/change-password` | Change password |
| `GET` | `/me/stats` | Dashboard stats |
| `DELETE` | `/me` | Delete account and all data |

### Documents — `/api/v1/documents`

| Method | Path | Rate limit | Description |
|---|---|---|---|
| `POST` | `/upload` | 10/min | Upload PDF or DOCX (max 5 MB) |
| `GET` | `/` | — | List all documents |
| `DELETE` | `/{id}` | — | Delete a document |

### Analyses — `/api/v1/analyses`

| Method | Path | Rate limit | Auth | Description |
|---|---|---|---|---|
| `POST` | `/cv` | 5/min | ✅ | CV analysis (score 0–100, strengths, gaps, action items) |
| `POST` | `/cover-letter` | 5/min | ✅ | Cover letter generation |
| `POST` | `/interview-prep` | 5/min | ✅ | Interview question preparation from CV + job description |
| `POST` | `/match` | 5/min | ✅ | CV ↔ job description ATS match score |
| `POST` | `/cold-email` | 5/min | ✅ | Generate a cold outreach email from CV + job description |
| `POST` | `/technical-interview` | 5/min | ✅ | Topic-based interview questions (no CV required) |
| `POST` | `/coding-challenge` | 5/min | ✅ | Generate a coding challenge by topic and difficulty |
| `POST` | `/run-code` | 10/min | ✅ | Execute code in a sandbox (Python, JS, Java, C++) |
| `POST` | `/evaluate-code` | 5/min | ✅ | AI evaluation of a submitted code solution |
| `POST` | `/evaluate-answer` | 5/min | ✅ | Evaluate a mock interview answer |
| `POST` | `/extract-job` | 10/min | ✅ | Fetch a job posting URL and extract structured description |
| `GET` | `/skill-gaps` | — | ✅ | Aggregate missing skills across all job-match analyses |
| `GET` | `/cv-score-history` | — | ✅ | CV score over time (last N analyses, default 30) |
| `GET` | `/` | — | ✅ | List analyses (paginated, filterable) |
| `GET` | `/count` | — | ✅ | Count analyses (filterable) |
| `GET` | `/{id}` | — | ✅ | Get single analysis |
| `GET` | `/{id}/export/latex` | — | ✅ | Export a cover letter analysis as a downloadable LaTeX file |

**`POST /technical-interview` body:**
```json
{
  "topic": "System Design",
  "context": "FAANG interview",
  "num_questions": 5,
  "output_language": "en"
}
```

**`POST /coding-challenge` body:**
```json
{ "topic": "arrays", "difficulty": "medium" }
```
`difficulty`: `"easy"`, `"medium"`, or `"hard"`

**`POST /run-code` body:**
```json
{ "code": "print('hello')", "language": "python", "stdin": "" }
```
`language`: `"python"`, `"javascript"`, `"java"`, or `"cpp"`

**`POST /evaluate-code` body:**
```json
{
  "problem_title": "Two Sum",
  "problem_description": "Find two numbers that add up to target.",
  "code": "def two_sum(nums, target): ...",
  "language": "python",
  "execution_result": { "stdout": "[0,1]", "exit_code": 0 }
}
```

**`POST /extract-job` body:**
```json
{ "url": "https://jobs.example.com/senior-engineer-123" }
```
Fetches the page, strips HTML, and returns structured `{ title, company, description, requirements, … }`. Blocks localhost and RFC-1918 ranges (SSRF protection).

**`POST /cold-email` body:**
```json
{
  "document_id": "<uuid>",
  "job_description": "We are looking for…",
  "output_language": "en"
}
```

### CV Builder — `/api/v1/cv-builder`

| Method | Path | Rate limit | Auth | Description |
|---|---|---|---|---|
| `POST` | `/optimize` | 5/min | ✅ | Send raw CV data + target job; returns AI-enriched version |
| `POST` | `/export` | — | ✅ | Generate and download a PDF or DOCX from CV data |
| `GET` | `/saved` | — | ✅ | List all saved CVs for the current user |
| `POST` | `/saved` | — | ✅ | Save a named CV |
| `PUT` | `/saved/{id}` | — | ✅ | Update name or data of a saved CV |
| `DELETE` | `/saved/{id}` | — | ✅ | Delete a saved CV |

`output_format`: `"pdf"` or `"docx"` — `template`: `"modern"`, `"classic"`, or `"minimal"`

### Applications — `/api/v1/applications`

| Method | Path | Description |
|---|---|---|
| `POST` | `/` | Add application |
| `GET` | `/` | List applications (optional `?status=` filter) |
| `PATCH` | `/{id}` | Update status / notes / dates / follow-up reminder |
| `DELETE` | `/{id}` | Remove application |

**Application fields include `follow_up_date`** — an optional ISO-8601 datetime for follow-up reminders. The UI displays overdue and due-soon indicators on Kanban cards.

### Interview Reports — `/api/v1/interview-reports`

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/public` | ❌ | Browse reports without an account — respects `is_anonymous` flag |
| `GET` | `/` | ✅ | Search reports by `?company=` and/or `?job=`; paginated |
| `POST` | `/` | ✅ | Share a new interview experience |
| `DELETE` | `/{id}` | ✅ | Delete own report (403 if not owner) |

**`POST /` body:**
```json
{
  "company_name": "Google",
  "job_title": "Software Engineer",
  "questions": ["Tell me about yourself", "Design a URL shortener"],
  "difficulty": "hard",
  "outcome": "offer",
  "interview_date": "2024-03-15",
  "is_anonymous": true
}
```

`difficulty`: `"easy"`, `"medium"`, or `"hard"` (optional) — `outcome`: `"offer"`, `"rejected"`, `"pending"`, or `"withdrew"` (optional)

---

## Security

- **Magic-byte file validation** — MIME type detected from file content, not the browser's `Content-Type` header
- **UUID stored filenames** — no user-controlled path ever reaches disk
- **SSRF protection** — job URL extraction blocks localhost, 127.0.0.1, and all RFC-1918 ranges before making any outbound request
- **Silent JWT refresh** — Axios interceptor queues concurrent requests during refresh, redirects to `/login` on failure with a session-expiry toast
- **Rate limiting** — SlowAPI: 5/min on AI endpoints, 3/min on forgot-password, 10/min on uploads, 200/min global
- **Timing-safe password check** — bcrypt via `passlib`; constant-time even on missing users (avoids email enumeration)
- **Security headers** — `X-Content-Type-Options`, `X-Frame-Options: DENY`, `X-XSS-Protection`, `Referrer-Policy`, `Strict-Transport-Security` (production only)
- **Structured AI error handling** — Mistral 429 → HTTP 429; parse failures → HTTP 502; no raw stack traces
- **Strict CORS** — only origins listed in `ALLOWED_ORIGINS`
- **No stack traces in responses** — global exception handler returns a generic 500 message in production
- **Secrets via environment only** — no hardcoded keys in source

---

## Production Deployment

```bash
# Build and start
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d

# Apply migrations
docker compose exec backend alembic upgrade head
```

Checklist before going live:
- [ ] `ENVIRONMENT=production` in `.env`
- [ ] `SECRET_KEY` is a cryptographically random 64+ character string
- [ ] `ALLOWED_ORIGINS` set to your actual domain
- [ ] `APP_URL` set to your actual domain (for reset-password links)
- [ ] SMTP credentials configured for real email delivery
- [ ] PostgreSQL password is strong
- [ ] HTTPS / TLS termination in front of nginx (e.g. via Caddy or Nginx Proxy Manager)
- [ ] Redis is reachable (included automatically in docker-compose)
- [ ] Prometheus scraping `/metrics` (or restrict the endpoint to internal network only)
- [ ] Pre-commit hooks installed (`pre-commit install`)

---

## Team

Mohamed Lemseffer · Mohamed Amine Chakroun · Malek Aouadi · Youssef Erabhaoui · Mohammed Iich · Hamza El Karchouni · Ines Chebbi
