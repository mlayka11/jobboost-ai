# JobBoost AI (Français)

Assistant IA pour candidatures — projet SMART.

TL;DR

- Outils IA : analyse de CV, lettres de motivation, scan ATS, préparation aux entretiens, emails de prospection, optimisation LinkedIn.
- Backend : FastAPI (Python 3.12). Frontend : React + Vite (TypeScript).
- Lancez avec Docker Compose ; définissez `MISTRAL_API_KEY` dans `.env` pour activer les fonctionnalités IA.

--

## Démarrage rapide

Prérequis

- Docker & Docker Compose
- Clé API Mistral (free tier) : https://console.mistral.ai

Cloner et configurer

```bash
git clone https://github.com/HamzaElKa/PLD-SMART.git
cd PLD-SMART
cp .env.example .env
# Éditez .env et renseignez au minimum : SECRET_KEY, MISTRAL_API_KEY, POSTGRES_PASSWORD
```

Lancer (dev)

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build -d
docker compose exec backend alembic upgrade head
```

URLs

- Frontend : http://localhost:5173
- API backend : http://localhost:8001 (Swagger : /docs, ReDoc : /redoc)

--

## Contenu du dépôt (résumé)

- `backend/` — application FastAPI, modèles, service IA, tests
- `frontend/` — React + Vite, composants, tests e2e (Playwright)
- `extension/` — extension Chrome MV3 pour extraction de JD
- fichiers `docker-compose*.yml` pour dev/prod

--

## Fonctionnalités (principales)

- Analyse et optimisation de CV, générateur de lettres de motivation
- Scan ATS, mise en correspondance CV/job, comparaison d'offres
- Préparation aux entretiens, entretiens simulés, évaluation de réponses
- Suivi d'applications (Kanban), analytics, gestion de documents
- Optimiseur LinkedIn, CV partageable, flux d'expériences d'entretiens communautaires

--

## Variables d'environnement

Copiez `.env.example` → `.env` et définissez au minimum :

- `SECRET_KEY` (>= 32 caractères)
- `MISTRAL_API_KEY` (obligatoire pour IA)
- `POSTGRES_*` si vous n'utilisez pas la base Docker fournie

Optionnel : `REDIS_URL` pour activer le cache des réponses IA (réduit les appels API).

Voir `.env.example` pour la liste complète.

--

## Commandes utiles (dev)

Backend (depuis la racine) :

```bash
docker compose up -d --build backend
docker compose exec backend alembic upgrade head
docker compose exec backend pytest -v
```

Frontend :

```bash
cd frontend
npm install
npm run dev
npm run build
npm run test
```

E2E (Playwright) :

```bash
cd frontend
npx playwright install --with-deps
npm run test:e2e
```

--

## Observabilité et qualité

- Endpoint Prometheus : `/metrics`
- Logs structurés en production ; logs lisibles en dev
- Intégration Sentry optionnelle (`SENTRY_DSN`, `VITE_SENTRY_DSN`)
- Hooks pre-commit : `ruff`, `ruff-format`, `mypy`, `prettier`

--

## Remarques sur l'IA

- Les appels IA utilisent Mistral (`mistral-small-latest`) avec retry/backoff et contrats Pydantic stricts (`backend/app/services/ai_service.py`).
- Si `MISTRAL_API_KEY` est absent ou invalide, les endpoints IA renvoient 502 : "AI service temporarily unavailable." (voir `.env`).
- Activez `REDIS_URL` pour mettre en cache les réponses identiques et diminuer le risque d'atteindre les limites.

--

## Tests

Backend :

```bash
docker compose exec backend pytest tests/ -v
```

Les tests frontend (unitaires et e2e) sont dans `frontend/`.

--

## Contribution

- Voir `CONTRIBUTING.md` pour le process PR et les règles de style.
- Installez les hooks :

```bash
pip install pre-commit
pre-commit install
```
