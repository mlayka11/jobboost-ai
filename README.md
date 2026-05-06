# JobBoost AI

An AI-powered job application assistant platform built as part of the SMART academic project.

---

## Features

### Core AI Tools

| Feature | Description |
|---|---|
| **CV Analysis** | Score 0–100 with strengths, weaknesses, keyword gaps, and action items |
| **Cover Letter Generator** | Tailored cover letter from your CV + job description in seconds |
| **Job Match Score** | ATS-style compatibility score between your CV and a job posting |
| **Cold Email Generator** | AI-crafted cold outreach email from your CV and a target job/company |
| **Interview Preparation** | Personalised questions with tips and answer structure hints |
| **Mock Interview** | Live Q&A with AI-evaluated answers and per-question coaching, voice input via Web Speech API |
| **ATS Scanner** | Check if your CV passes ATS filters — score, missing keywords, formatting flags, quick wins |
| **LinkedIn Optimizer** | Rewrite your headline, About section, and experience bullets for maximum recruiter visibility |
| **Offer Comparison** | Compare up to 5 job offers side-by-side with AI scoring, pros/cons, red flags, and negotiation tips |
| **Follow-up Email Generator** | Generate professional follow-up emails from any tracked application in one click |

### CV Builder

| Feature | Description |
|---|---|
| **CV Builder** | 5-step wizard to build a professional CV — AI-optimised bullets, exportable as PDF or DOCX |
| **CV Score History** | Dashboard chart tracking your CV score improvements over time |
| **Shareable CV** | Generate a public share link for any saved CV — accessible without login at `/cv/:token` |
| **CV Diff Viewer** | Compare any two saved CV versions side by side — changed fields highlighted red/green |

### Application Tracking

| Feature | Description |
|---|---|
| **Application Tracker** | Kanban pipeline: Saved → Applied → Phone Screen → Interview → Offer, drag-and-drop with follow-up reminder dates |
| **Application Analytics** | Response rate, avg days-to-reply, top companies, and monthly application histogram |
| **Job URL Extraction** | Paste any job posting URL — AI extracts the description automatically (SSRF-protected) |

### Community & Utilities

| Feature | Description |
|---|---|
| **Interview Reports** | Community-driven interview experience sharing — search by company or position, post anonymously |
| **Public Interview Feed** | Browse community interview reports without an account at `/interviews` |
| **Skill Gap Tracker** | Aggregates missing skills across all your job-match analyses — ranked by frequency |
| **Analysis History** | Paginated, filterable history of every past AI result |
| **Document Manager** | Upload and manage CVs and cover letters (PDF, DOCX, or TEX, max 5 MB) |
| **Browser Extension** | Chrome MV3 extension — one-click job description extraction from any job listing page |

### Platform

| Feature | Description |
|---|---|
| **Command Palette** | ⌘K / Ctrl+K quick-navigate to any page from anywhere in the app |
| **Career Sequence Rail** | Route-aware Source → Match → Track → Prepare → Decide progress system across authenticated pages |
| **Career Copilot** | Contextual next-best-action panel powered by live profile, application, document, and analysis signals |
| **Animated Intelligence Layer** | Landing signal runway plus Opportunity Radar, CV Impact Scanner, Momentum Engine, Skill Constellation, Response Sonar, Application Orbit, Interview War Room, and Offer Battleground widgets |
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
| Auth | JWT access tokens in memory + 7-day httpOnly refresh-cookie rotation · bcrypt |
| AI | Mistral AI (`mistral-small-latest`) with exponential-backoff retry, strict Pydantic output contracts, prompt versioning |
| Code execution | Piston API (external sandbox — Python, JS, Java, C++) |
| Storage | S3-compatible object storage (boto3) with local disk fallback |
| State | Zustand (auth) · TanStack Query (server cache) |
| Animations | Framer Motion |
| PDF / DOCX / TEX | PyPDF2 · python-docx · reportlab |
| HTML scraping | httpx · BeautifulSoup4 · lxml |
| Rate limiting | SlowAPI — user-ID-keyed for authenticated requests, IP-keyed for anonymous |
| Email | SMTP (configurable) — falls back to dev-mode URL logging |
| Observability | Prometheus metrics (`/metrics`) · request IDs (`X-Request-ID`) · JSON structured logging (production) · Sentry |
| Containerisation | Docker · Docker Compose |
| Testing | pytest · Vitest · React Testing Library · Playwright (E2E) |
| Code quality | pre-commit — ruff · ruff-format · mypy · prettier |

---

## Architecture

```
Browser / Chrome Extension
  │
  ▼
┌─────────────────────┐     ┌──────────────────────────────────┐
│  React + Vite       │────▶│  FastAPI (Python 3.12)           │
│  Port 5173 (dev)    │     │  Port 8000 (internal)            │
│  Port 80  (prod)    │     │                                  │
└─────────────────────┘     │  /api/v1/auth                    │
                            │  /api/v1/users                   │
       Axios API client     │  /api/v1/documents               │
       access token memory  │  /api/v1/analyses                │
       httpOnly refresh     │  /api/v1/applications            │
                            │  /api/v1/cv-builder              │
                            │  /api/v1/interview-reports       │
                            │  /metrics  (Prometheus)          │
                            └───────────┬──────────────────────┘
                                       │
          ┌────────────────────────────┼──────────────────────┐
          ▼                            ▼                       ▼
   PostgreSQL 16               Mistral AI API          S3 / local disk
   (SQLAlchemy 2)              (REST over TLS)         (PDF / DOCX / TEX)
          │                            │
          ▼                            ▼
      Redis 7                   Piston API
   (AI response cache)       (sandboxed code exec)
   TTL 1 h · LRU eviction
```

---

## Project Structure

```
PLD-SMART/
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/     # auth, users, documents, analyses, applications, cv_builder, interview_reports
│   │   ├── core/                 # config, database, security, rate_limit
│   │   ├── models/               # SQLAlchemy ORM (User, Document, Analysis, Application, SavedCV, InterviewReport)
│   │   ├── schemas/              # Pydantic request / response schemas
│   │   └── services/             # ai_service, ai_contracts, cv_service, file_service, email_service, cache_service, code_service
│   ├── alembic/versions/         # DB migrations (0001 → 0011)
│   ├── tests/                    # pytest suite
│   └── requirements.txt
├── extension/                    # Chrome MV3 browser extension
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.js
│   └── README.md
├── .pre-commit-config.yaml       # ruff · ruff-format · mypy · prettier
├── frontend/
│   └── src/
│       ├── api/                  # Axios clients (analyses, cvBuilder, documents, applications, …)
│       ├── components/           # Layout, Navbar, CommandPalette, CareerSequence, CareerCopilotPanel, animated intelligence widgets, UI primitives
│       ├── locales/              # en.json, fr.json
│       ├── pages/
│       │   ├── LandingPage.tsx           # Unauthenticated marketing page
│       │   ├── PublicInterviewsPage.tsx  # Public interview feed (no auth)
│       │   ├── PublicCVPage.tsx          # Shareable CV view via token (no auth)
│       │   ├── DashboardPage.tsx         # Dashboard + CV score history + quick actions
│       │   ├── AnalysePage.tsx           # Core AI tools hub
│       │   ├── ATSScannerPage.tsx        # ATS scan tool
│       │   ├── LinkedInOptimizerPage.tsx # LinkedIn profile optimizer
│       │   ├── OfferComparePage.tsx      # Multi-offer comparison
│       │   ├── AnalyticsPage.tsx         # Application analytics dashboard
│       │   ├── CVDiffPage.tsx            # CV version diff viewer
│       │   ├── ApplicationsPage.tsx      # Kanban tracker + follow-up modal
│       │   └── …
│       ├── e2e/                  # Playwright end-to-end tests
│       └── store/                # Zustand auth store
├── docker-compose.yml
├── docker-compose.dev.yml
├── docker-compose.prod.yml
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
| `DATABASE_URL` | Local backend | — | PostgreSQL connection string; Docker Compose builds this automatically from `POSTGRES_*` |
| `SECRET_KEY` | ✅ | — | JWT signing key — min 32 characters, random |
| `MISTRAL_API_KEY` | ✅ | — | Mistral AI API key |
| `POSTGRES_DB` | ✅ | `jobboost_db` | PostgreSQL database name |
| `POSTGRES_USER` | ✅ | `jobboost_user` | PostgreSQL user |
| `POSTGRES_PASSWORD` | ✅ | — | PostgreSQL password |
| `ENVIRONMENT` | | `development` | `development` or `production` |
| `ALLOWED_ORIGINS` | | `http://localhost:5173` | Comma-separated CORS origins |
| `APP_URL` | | `http://localhost:5173` | Base URL for reset-password links |
| `MAX_FILE_SIZE_MB` | | `5` | Maximum upload size in MB |
| `UPLOAD_DIR` | | `uploads` | Local upload directory when S3-compatible storage is not configured |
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
| `SENTRY_DSN` | | `""` | Backend Sentry DSN — leave blank to disable backend error monitoring |
| `VITE_SENTRY_DSN` | | `""` | Frontend Sentry DSN — leave blank to disable frontend error monitoring |
| `VITE_API_URL` | | `/api/v1` | Optional frontend API base URL override; normally not needed behind the Vite/nginx proxy |
| `AWS_ACCESS_KEY_ID` | | `""` | S3 / R2 / MinIO access key |
| `AWS_SECRET_ACCESS_KEY` | | `""` | S3 / R2 / MinIO secret key |
| `AWS_BUCKET_NAME` | | `""` | Bucket name for file uploads |
| `AWS_REGION` | | `us-east-1` | AWS region (or any value for R2/MinIO) |
| `AWS_ENDPOINT_URL` | | `""` | Custom endpoint for Cloudflare R2 or MinIO; leave empty for AWS S3 |

> **S3 storage:** When `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_BUCKET_NAME` are set the app stores uploaded files in S3-compatible object storage. Without them, files are stored on the local filesystem under `UPLOAD_DIR` — fine for development but not for multi-replica production deployments.

> **Email:** If `SMTP_HOST` / `SMTP_USER` are empty, password-reset links are only logged to the backend console and shown in the UI (dev mode). Set the SMTP variables to enable real email delivery.

> **Redis caching:** When `REDIS_URL` is not set, the app runs normally with every AI call going directly to Mistral. With Redis enabled, identical requests are served from cache (TTL 1 hour), dramatically reducing Mistral API usage.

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

The backend exposes a `/metrics` endpoint in Prometheus text format:

```bash
curl http://localhost:8001/metrics
```

| Metric | Description |
|---|---|
| `http_requests_total` | Request count by method, path, and status code |
| `http_request_duration_seconds` | Response time histogram |
| `http_requests_in_progress` | In-flight requests gauge |

### Structured logging

In `ENVIRONMENT=production`, the backend emits JSON log lines (via `python-json-logger`). In development, logs are plain text.

### Request tracing

Every response includes an `X-Request-ID` header. Clients may send their own `X-Request-ID`; otherwise the backend creates one and includes the same `request_id` in HTTP, validation, and generic error responses.

### Sentry

Set `SENTRY_DSN` to enable backend error monitoring and `VITE_SENTRY_DSN` to enable frontend error monitoring. Both are optional and no-op when left blank.

---

## Code Quality

### Pre-commit hooks

```bash
pip install pre-commit
pre-commit install
```

| Hook | What it checks |
|---|---|
| `ruff` | Linting + auto-fix for backend Python |
| `ruff-format` | Code formatting for backend Python |
| `mypy` | Static type checking for backend (`app/` only) |
| `prettier` | Formatting for frontend TS/TSX/CSS/JSON |
| `trailing-whitespace` | No trailing whitespace |
| `detect-private-key` | No secrets accidentally committed |

```bash
pre-commit run --all-files
```

---

## Running Tests

### Backend

```bash
docker compose exec backend pytest tests/ -v
docker compose exec backend pytest tests/ --cov=app --cov-report=term-missing
```

### Frontend (unit)

```bash
cd frontend
npm test
npm run lint
npm run build
```

### Frontend (E2E — Playwright)

```bash
cd frontend
npx playwright install --with-deps
npm run test:e2e        # headless
npm run test:e2e:ui     # Playwright UI mode
```

Backend test files:

| File | What it covers |
|---|---|
| `tests/test_main.py` | App import, routes registered, health endpoint |
| `tests/test_auth.py` | Register, login, cookie refresh rotation, logout, forgot/reset password |
| `tests/test_users.py` | Profile CRUD, stats, recommendations, change password, delete account |
| `tests/test_analyses.py` | List, count, filter, get by ID, ownership isolation |
| `tests/test_documents.py` | List, upload, delete, ownership isolation |
| `tests/test_cv_builder.py` | Optimize, export, saved CV CRUD, share/unshare, diff |
| `tests/test_interview_reports.py` | Create, search, paginate, delete |
| `tests/test_analyses_advanced.py` | Cover letter, interview prep, job match, job extraction, cold email, coding challenge, ATS scan, offer compare, LinkedIn optimize |
| `tests/test_applications.py` | CRUD, status filter, analytics endpoint |
| `tests/test_services.py` | AI service internals: retry logic, JSON parsing, cache |

---

## API Reference

Full interactive docs at `/docs` (Swagger UI) or `/redoc`.

### Health

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Service health and API version |

### Auth — `/api/v1/auth`

| Method | Path | Rate limit | Description |
|---|---|---|---|
| `POST` | `/register` | 5/min | Create account |
| `POST` | `/login` | 10/min | Return an access token and set the httpOnly refresh cookie |
| `POST` | `/refresh` | 20/min | Rotate the refresh cookie and return a new access token |
| `POST` | `/logout` | — | Invalidate the stored refresh token and clear the refresh cookie |
| `GET` | `/me` | — | Get current user |
| `POST` | `/forgot-password` | 3/min | Request password reset email |
| `POST` | `/reset-password` | 5/min | Reset password with token |

### Users — `/api/v1/users`

| Method | Path | Description |
|---|---|---|
| `GET` | `/me` | Get profile |
| `PATCH` | `/me` | Update name / job title / bio |
| `POST` | `/me/change-password` | Change password (invalidates active sessions) |
| `GET` | `/me/stats` | Dashboard stats |
| `GET` | `/me/recommendations` | Ranked next-best career actions for the copilot panel |
| `DELETE` | `/me` | Delete account and all data |

### Documents — `/api/v1/documents`

| Method | Path | Rate limit | Description |
|---|---|---|---|
| `POST` | `/upload` | 10/min | Upload PDF, DOCX, or TEX (max 5 MB, content-validated) |
| `GET` | `/` | — | List all documents |
| `GET` | `/{id}` | — | Get a document record |
| `DELETE` | `/{id}` | — | Delete a document |

### Analyses — `/api/v1/analyses`

| Method | Path | Rate limit | Description |
|---|---|---|---|
| `POST` | `/cv` | 5/min | CV analysis (score 0–100, strengths, gaps, action items) |
| `POST` | `/cover-letter` | 5/min | Cover letter generation |
| `POST` | `/interview-prep` | 5/min | Interview question preparation |
| `POST` | `/match` | 5/min | CV ↔ job description ATS match score |
| `POST` | `/cold-email` | 5/min | Cold outreach email from CV + job description |
| `POST` | `/technical-interview` | 5/min | Topic-based interview questions (no CV required) |
| `POST` | `/coding-challenge` | 5/min | Generate a coding challenge by topic and difficulty |
| `POST` | `/run-code` | 10/min | Execute code in a sandbox (Python, JS, Java, C++) |
| `POST` | `/evaluate-code` | 5/min | AI evaluation of a submitted code solution |
| `POST` | `/evaluate-answer` | 5/min | Evaluate a mock interview answer |
| `POST` | `/extract-job` | 10/min | Extract structured job data from a public URL or pasted page text |
| `POST` | `/ats-scan` | 5/min | ATS scan — score, missing keywords, formatting flags |
| `POST` | `/followup-email` | 5/min | Generate a follow-up email for a tracked application |
| `POST` | `/compare-offers` | 5/min | AI-powered comparison of up to 5 job offers |
| `POST` | `/linkedin-optimize` | 5/min | LinkedIn profile headline + About section rewrite |
| `GET` | `/skill-gaps` | — | Aggregate missing skills across all job-match analyses |
| `GET` | `/cv-score-history` | — | CV score over time (last N analyses) |
| `GET` | `/` | — | List analyses (paginated, filterable) |
| `GET` | `/count` | — | Count analyses |
| `GET` | `/{id}` | — | Get single analysis |
| `GET` | `/{id}/export/latex` | — | Export cover letter as LaTeX file |

**Selected endpoint bodies:**

`POST /extract-job`
```json
{
  "url": "https://jobs.example.com/backend-engineer"
}
```

or, for browser-extension/manual capture:

```json
{
  "raw_text": "Backend Engineer at Stripe. Build reliable APIs…"
}
```

`POST /ats-scan`
```json
{
  "document_id": "<uuid>",
  "job_description": "We are looking for…"
}
```

`POST /followup-email`
```json
{
  "company_name": "Stripe",
  "job_title": "Software Engineer",
  "days_since_applied": 10,
  "notes": "Applied via LinkedIn referral"
}
```

`POST /compare-offers`
```json
{
  "offers": [
    { "name": "Stripe", "salary": "$180k", "remote": "hybrid", "role_level": "senior" },
    { "name": "Shopify", "salary": "$170k", "remote": "full-remote" }
  ],
  "priorities": ["compensation", "remote", "growth"]
}
```

`POST /linkedin-optimize`
```json
{
  "linkedin_text": "Senior engineer with 5 years…",
  "target_role": "Staff Engineer at a Series B startup"
}
```

### Applications — `/api/v1/applications`

| Method | Path | Description |
|---|---|---|
| `GET` | `/analytics` | Response rate, avg days-to-reply, pipeline counts, monthly histogram |
| `POST` | `/` | Add application |
| `GET` | `/` | List applications (optional `?status=` filter) |
| `GET` | `/{id}` | Get one application |
| `PATCH` | `/{id}` | Update status / notes / dates / follow-up reminder |
| `DELETE` | `/{id}` | Remove application |

### CV Builder — `/api/v1/cv-builder`

| Method | Path | Rate limit | Description |
|---|---|---|---|
| `POST` | `/optimize` | 5/min | AI-enriched CV data from raw input + target job |
| `POST` | `/export` | — | Generate and download a PDF or DOCX |
| `GET` | `/saved` | — | List all saved CVs |
| `POST` | `/saved` | — | Save a named CV |
| `PUT` | `/saved/{id}` | — | Update a saved CV |
| `DELETE` | `/saved/{id}` | — | Delete a saved CV |
| `POST` | `/saved/{id}/share` | — | Enable public sharing — returns `share_token` |
| `DELETE` | `/saved/{id}/share` | — | Disable public sharing |
| `GET` | `/public/{token}` | — | Fetch a publicly shared CV (no auth required) |
| `GET` | `/saved/{id_a}/diff/{id_b}` | — | Return both CV data objects for comparison |

### Interview Reports — `/api/v1/interview-reports`

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/public` | ❌ | Browse reports without login |
| `GET` | `/` | ✅ | Search by `?company=` / `?job=`; paginated |
| `POST` | `/` | ✅ | Share a new interview experience |
| `DELETE` | `/{id}` | ✅ | Delete own report |

---

## Browser Extension

A Chrome MV3 extension in `extension/` lets users extract job descriptions from any job listing page with one click or by manually pasting page text.

1. Go to `chrome://extensions/` → enable **Developer Mode**
2. Click **Load unpacked** → select the `extension/` folder
3. Enter your JobBoost AI API URL (`http://localhost:8001` in Docker dev) and credentials in the popup
4. On any job posting page, click the extension icon → **Extract from this page**

The extension calls `POST /api/v1/analyses/extract-job` with captured `raw_text` and renders structured results (job title, company, location, normalized job description) directly in the popup.

---

## Security

- **Magic-byte file validation** — PDF and DOCX MIME types are detected from file content, with UTF-8 validation for TEX uploads
- **Content integrity check** — PDF and DOCX files are parsed before saving; password-protected or corrupt files are rejected with HTTP 422
- **UUID stored filenames** — no user-controlled path ever reaches disk
- **SSRF protection** — job URL extraction blocks localhost, 127.0.0.1, and all RFC-1918 ranges
- **Silent JWT refresh** — short-lived access token stays in memory; refresh token is stored only as a hashed server-side value and rotated through an httpOnly cookie
- **Concurrent refresh queueing** — Axios interceptor queues concurrent 401 retries and redirects to `/login` on refresh failure
- **User-based rate limiting** — authenticated requests are keyed by user ID (not IP), preventing bypass via VPN/proxy rotation
- **Exponential-backoff Mistral retry** — retries on 429 and transient errors with delays [1 s, 3 s]; non-retryable errors (auth, bad request) fail immediately
- **Strict AI response contracts** — Mistral JSON is validated against Pydantic contracts before storage; outputs carry model and prompt-version metadata internally
- **Request ID propagation** — every response and error body can be correlated with `X-Request-ID`
- **Password hashing** — bcrypt via `passlib`; auth endpoints return generic failure messages where account enumeration would be risky
- **Security headers** — `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `X-XSS-Protection`, `Referrer-Policy`, `Strict-Transport-Security` (production only)
- **Strict CORS** — only origins listed in `ALLOWED_ORIGINS`
- **No stack traces in responses** — global exception handler returns a generic 500 message in production
- **Secrets via environment only** — no hardcoded keys in source

---

## Production Deployment

### Option A — Azure (déployé ✅)

L'application est déployée sur Microsoft Azure. Voir [DEPLOYMENT.md](DEPLOYMENT.md) pour le guide complet.

| Service | URL |
|---|---|
| Frontend | https://red-sky-09b821f03.7.azurestaticapps.net |
| Backend API | https://jobboost-backend.livelyplant-d357cb5a.francecentral.azurecontainerapps.io |
| API Docs | https://jobboost-backend.livelyplant-d357cb5a.francecentral.azurecontainerapps.io/docs |

**Redéploiement frontend** — automatique à chaque `git push origin main` via GitHub Actions.

**Redéploiement backend** — manuel, rebuilder l'image et mettre à jour le Container App :

```bash
cd backend
docker buildx build --platform linux/amd64 --provenance=false \
  -t jobboostregistry.azurecr.io/jobboost-backend:v3 --push .
az containerapp update --name jobboost-backend --resource-group jobboost-rg \
  --image jobboostregistry.azurecr.io/jobboost-backend:v3
```

### Option B — Auto-hébergé (Docker Compose)

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
docker compose exec backend alembic upgrade head
```

Checklist before going live:

- [ ] `ENVIRONMENT=production` in `.env`
- [ ] `SECRET_KEY` is a cryptographically random 64+ character string
- [ ] `ALLOWED_ORIGINS` set to your actual domain
- [ ] `APP_URL` set to your actual domain (for reset-password links)
- [ ] `VITE_API_URL` set only if the frontend is not served behind the included proxy
- [ ] SMTP credentials configured for real email delivery
- [ ] `SENTRY_DSN` / `VITE_SENTRY_DSN` configured if error monitoring is required
- [ ] PostgreSQL password is strong
- [ ] HTTPS / TLS termination in front (e.g. Caddy or Nginx Proxy Manager)
- [ ] Redis is reachable (included automatically in docker-compose)
- [ ] S3 bucket configured if running multiple replicas or using persistent storage
- [ ] Prometheus scraping `/metrics` (or restrict to internal network)
- [ ] Pre-commit hooks installed (`pre-commit install`)

---

## Team

Mohamed Lemseffer · Mohamed Amine Chakroun · Malek Aouadi · Youssef Erabhaoui · Mohammed Iich · Hamza El Karchouni · Ines Chebbi
