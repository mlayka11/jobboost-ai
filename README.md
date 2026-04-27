# JobBoost AI

An AI-powered job application assistant platform built as part of the SMART/AGIR academic project.

## What it does

JobBoost AI helps job seekers (students, graduates, career changers) with:
- **CV Analysis** — structured feedback on your resume
- **Cover Letter Generation** — tailored letters from your CV and a job description
- **Interview Preparation** — anticipated questions and suggested answers
- **Job Match** — compatibility score between your CV and a job offer
- **Document Management** — upload and manage your CVs and cover letters
- **Application Tracking** — keep track of your job applications
- **History** — browse all past AI analyses

## Team

Mohamed Lemseffer, Mohamed Amine Chakroun, Malek Aouadi, Youssef Erabhaoui, Mohammed Iich, Hamza El Karchouni, Ines Chebbi

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | FastAPI (Python) |
| Frontend | React + Vite + TypeScript + TailwindCSS |
| Database | PostgreSQL via SQLAlchemy + Alembic |
| Auth | Custom JWT (access + refresh tokens) + bcrypt |
| AI | Mistral AI API |
| Containerization | Docker + Docker Compose |

## Project Structure

```
PLD-SMART/
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/   # users, documents, analyses, applications
│   │   ├── core/               # config, database, security
│   │   ├── models/             # SQLAlchemy models
│   │   ├── schemas/            # Pydantic schemas
│   │   └── services/           # AI service, file service
│   ├── alembic/                # database migrations
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── api/                # Axios API clients
│       ├── components/         # UI components + layout
│       ├── pages/              # Landing, Login, Register, Dashboard,
│       │                       # Documents, Analyse, Interview, Applications,
│       │                       # History, Profile
│       └── store/              # Zustand auth store
├── docker-compose.yml          # production
├── docker-compose.dev.yml      # development (hot reload)
└── .env.example
```

## Getting Started

### Prerequisites

- Docker and Docker Compose
- A Mistral AI API key

### Setup

1. Clone the repository
```bash
git clone https://github.com/HamzaElKa/PLD-SMART.git
cd PLD-SMART
```

2. Copy the environment file and fill in your values
```bash
cp .env.example .env
```

3. Start in development mode (hot reload)
```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

4. Run database migrations
```bash
docker compose exec backend alembic upgrade head
```

The API will be available at `http://localhost:8000` and the frontend at `http://localhost:5173`.

### Production

```bash
docker compose up --build -d
```

## API

Interactive API docs are available at `http://localhost:8000/docs` once the backend is running.

Main endpoints:
- `POST /api/v1/auth/register` — create account
- `POST /api/v1/auth/login` — get JWT tokens
- `POST /api/v1/documents/upload` — upload CV or cover letter
- `POST /api/v1/analyses/` — run an AI analysis
- `GET /api/v1/analyses/history` — get past analyses
- `GET/POST /api/v1/applications/` — manage job applications

## Security

- Rate limiting on all routes (slowapi)
- Magic byte file validation (PDF and DOCX only)
- UUID-based stored filenames — no user-controlled paths on disk
- Path traversal prevention
- Timing-safe password comparison
- Security headers middleware
- No stack traces in error responses (production)
- Strict CORS — configured origins only
- Secrets managed via environment variables only
