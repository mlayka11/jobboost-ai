# JobBoost AI

An AI-powered job application assistant platform built as part of the SMART/AGIR academic project.

## Features

| Feature | Description |
|---|---|
| **CV Analysis** | Score 0–100 with strengths, weaknesses, keyword gaps, and action items |
| **Cover Letter Generator** | Tailored cover letter from your CV + job description in seconds |
| **Job Match Score** | ATS-style compatibility score between your CV and a job posting |
| **Interview Preparation** | Personalised questions with tips and answer structure hints |
| **Mock Interview** | Live Q&A with AI-evaluated answers and per-question coaching |
| **Document Manager** | Upload and manage CVs and cover letters (PDF or DOCX, max 5 MB) |
| **Application Tracker** | Kanban-style pipeline: Saved → Applied → Phone Screen → Interview → Offer |
| **Analysis History** | Browse, filter, and re-read every past AI result |
| **Bilingual UI** | Full English and French support (i18n with react-i18next) |

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | FastAPI 0.111 · Python 3.12 |
| Frontend | React 18 · Vite · TypeScript · TailwindCSS |
| Database | PostgreSQL 16 · SQLAlchemy 2 · Alembic |
| Auth | JWT (30-min access + 7-day refresh) · bcrypt |
| AI | Mistral AI (`mistral-small-latest`) |
| State | Zustand (auth) · TanStack Query (server data) |
| Rate limiting | SlowAPI (5/min AI · 10/min uploads · 200/min global) |
| Containerisation | Docker · Docker Compose |

## Project Structure

```
PLD-SMART/
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/   # auth, users, documents, analyses, applications
│   │   ├── core/               # config, database, security, middleware
│   │   ├── models/             # SQLAlchemy ORM models
│   │   ├── schemas/            # Pydantic request/response schemas
│   │   └── services/           # ai_service.py, file_service.py
│   ├── alembic/                # database migrations
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── api/                # Axios clients (auth, users, documents, analyses, applications)
│       ├── components/         # Layout, Navbar, LanguageSwitcher, UI primitives
│       ├── locales/            # en.json, fr.json
│       ├── pages/              # Landing, Login, Register, Dashboard,
│       │                       # Documents, Analyse, InterviewSim,
│       │                       # Applications, History, Profile
│       └── store/              # Zustand auth store with silent token refresh
├── docker-compose.yml          # production
├── docker-compose.dev.yml      # development (hot reload)
└── .env.example
```

## Getting Started

### Prerequisites

- Docker and Docker Compose installed
- A [Mistral AI](https://console.mistral.ai/) API key (free tier works)

### Setup

1. **Clone the repository**
```bash
git clone https://github.com/HamzaElKa/PLD-SMART.git
cd PLD-SMART
```

2. **Configure environment variables**
```bash
cp .env.example .env
```
Edit `.env` and set at minimum:
```
MISTRAL_API_KEY=your_key_here
SECRET_KEY=<random 32+ char string>
```

3. **Start in development mode** (hot reload on both backend and frontend)
```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

4. **Run database migrations** (first time only)
```bash
docker compose exec backend alembic upgrade head
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8001 |
| API Docs (Swagger) | http://localhost:8001/docs |

### Production build

```bash
docker compose up --build -d
docker compose exec backend alembic upgrade head
```

## API Reference

Interactive docs at `/docs` (Swagger UI) or `/redoc` once the backend is running.

### Auth
| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/auth/register` | Create account |
| `POST` | `/api/v1/auth/login` | Get access + refresh tokens |
| `POST` | `/api/v1/auth/refresh` | Rotate tokens silently |

### Users
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/users/me` | Get profile |
| `PATCH` | `/api/v1/users/me` | Update name / job title / bio |
| `POST` | `/api/v1/users/me/change-password` | Change password |
| `GET` | `/api/v1/users/me/stats` | Dashboard stats (docs, analyses, apps, avg score) |

### Documents
| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/documents/upload` | Upload PDF or DOCX (max 5 MB) |
| `GET` | `/api/v1/documents/` | List all documents |
| `DELETE` | `/api/v1/documents/{id}` | Delete a document |

### Analyses
| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/analyses/` | Run CV analysis, cover letter, interview prep, or job match |
| `GET` | `/api/v1/analyses/` | List all analyses |
| `GET` | `/api/v1/analyses/{id}` | Get a single analysis result |
| `POST` | `/api/v1/analyses/interview/evaluate` | Evaluate a mock-interview answer |

### Applications
| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/applications/` | Add a job application |
| `GET` | `/api/v1/applications/` | List applications (optional `?status=` filter) |
| `PATCH` | `/api/v1/applications/{id}` | Update status / notes |
| `DELETE` | `/api/v1/applications/{id}` | Remove an application |

## Security

- **Magic-byte file validation** — MIME type detected from file content, not the browser's declared header (prevents DOCX rejection on Windows browsers and content spoofing)
- **UUID stored filenames** — no user-controlled path ever touches disk
- **Path traversal prevention** — storage paths are resolved and validated server-side
- **Silent token refresh** — Axios interceptor queues requests during refresh to avoid duplicate 401 loops
- **Rate limiting** — SlowAPI: 5/min on AI endpoints, 10/min on uploads, 200/min global
- **Timing-safe password comparison** — bcrypt via `passlib`
- **Structured AI error handling** — Mistral API errors return 502 Bad Gateway with a user-friendly message instead of a raw 500
- **Strict CORS** — only `ALLOWED_ORIGINS` from `.env`
- **No stack traces in production** — only in `ENVIRONMENT=development`
- **Secrets via environment only** — no hardcoded keys

## Team

Mohamed Lemseffer, Mohamed Amine Chakroun, Malek Aouadi, Youssef Erabhaoui, Mohammed Iich, Hamza El Karchouni, Ines Chebbi
