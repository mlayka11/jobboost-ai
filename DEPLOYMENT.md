# Guide de Déploiement — JobBoost AI sur Azure

Ce guide documente le déploiement complet de l'application sur Microsoft Azure.

## Architecture déployée

```
Internet
   │
   ▼
Azure Static Web Apps (Frontend React)
https://red-sky-09b821f03.7.azurestaticapps.net
   │
   │  VITE_API_URL
   ▼
Azure Container Apps (Backend FastAPI)
https://jobboost-backend.livelyplant-d357cb5a.francecentral.azurecontainerapps.io
   │
   ├──▶ Azure Database for PostgreSQL (jobboost-db)
   └──▶ Azure Cache for Redis (jobboost-redis)
```

## Ressources Azure créées

| Ressource | Nom | Type |
|---|---|---|
| Groupe de ressources | `jobboost-rg` | Resource Group |
| Base de données | `jobboost-db` | PostgreSQL Flexible Server |
| Cache | `jobboost-redis` | Azure Cache for Redis (C0) |
| Registre d'images | `jobboostregistry` | Azure Container Registry (Basic) |
| Backend | `jobboost-backend` | Azure Container Apps |
| Environnement | `jobboost-env` | Container Apps Environment |
| Frontend | `jobboost-frontend` | Azure Static Web Apps |

## Prérequis

- [Azure CLI](https://docs.microsoft.com/fr-fr/cli/azure/install-azure-cli) installé
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installé
- Un compte Azure avec crédit actif
- Un compte GitHub avec le repo du projet

---

## Étape 1 — Créer le groupe de ressources

Dans le portail Azure, créer un groupe de ressources nommé `jobboost-rg` en région `France Central`.

---

## Étape 2 — Base de données PostgreSQL

1. Rechercher **"Azure Database for PostgreSQL"** → Créer → Serveur flexible
2. Configuration :
   - Nom du serveur : `jobboost-db`
   - Région : `France Central`
   - Version : `16`
   - Type de charge : `Dev/Test`
   - Utilisateur admin : `jobboost_user`
   - Méthode auth : PostgreSQL uniquement
   - Réseau : Accès public + autoriser les services Azure
3. Après déploiement → Bases de données → Ajouter → `jobboost_db`

**Point de terminaison :**
```
jobboost-db.postgres.database.azure.com
```

**Chaîne de connexion :**
```
postgresql://jobboost_user:<MOT_DE_PASSE>@jobboost-db.postgres.database.azure.com/jobboost_db
```

---

## Étape 3 — Cache Redis

1. Rechercher **"Azure Cache pour Redis"** → Créer
2. Configuration :
   - Nom : `jobboost-redis`
   - Région : `France Central`
   - SKU : De base / C0 (250 MB)
3. Après déploiement → Clés d'accès → copier la **Chaîne de connexion principale**

**URL Redis pour Python :**
```
rediss://:<MOT_DE_PASSE>@jobboost-redis.redis.cache.windows.net:6380
```
> Le préfixe `rediss://` (double s) indique une connexion SSL obligatoire sur Azure.

---

## Étape 4 — Container Registry

1. Rechercher **"Container registries"** → Créer
2. Configuration :
   - Nom : `jobboostregistry`
   - Région : `France Central`
   - Plan : De base

### Builder et pusher l'image Docker

> ⚠️ Sur Mac Apple Silicon (M1/M2), il faut builder pour `linux/amd64` et désactiver provenance pour éviter les erreurs Azure.

```bash
# Se connecter à Azure
az login
az acr login --name jobboostregistry

# Builder et pusher l'image (depuis le dossier /backend)
cd backend
docker buildx build --platform linux/amd64 --provenance=false \
  -t jobboostregistry.azurecr.io/jobboost-backend:v2 \
  --push .
```

---

## Étape 5 — Backend (Azure Container Apps)

### 5.1 Créer le Container App

1. Rechercher **"Container Apps"** → Créer
2. Configuration de base :
   - Nom : `jobboost-backend`
   - Groupe de ressources : `jobboost-rg`
   - Région : `France Central`
   - Environnement : créer `jobboost-env` (redondance désactivée)
3. Configuration du conteneur :
   - Décocher "image de démarrage rapide"
   - Source : Azure Container Registry
   - Registre : `jobboostregistry.azurecr.io`
   - Image : `jobboost-backend`
   - Balise : `v2`
4. Entrée :
   - Activée
   - Trafic : depuis n'importe où
   - Type : HTTP
   - Port cible : `8000`

### 5.2 Ajouter les variables d'environnement

Dans la ressource → Conteneurs → Modifier et déployer → Variables d'environnement :

| Variable | Valeur |
|---|---|
| `DATABASE_URL` | `postgresql://jobboost_user:<pwd>@jobboost-db.postgres.database.azure.com/jobboost_db` |
| `REDIS_URL` | `rediss://:<pwd>@jobboost-redis.redis.cache.windows.net:6380` |
| `SECRET_KEY` | *(générer avec `python3 -c "import secrets; print(secrets.token_hex(32))"`)* |
| `MISTRAL_API_KEY` | *(clé depuis console.mistral.ai)* |
| `POSTGRES_PASSWORD` | *(mot de passe PostgreSQL)* |
| `POSTGRES_DB` | `jobboost_db` |
| `POSTGRES_USER` | `jobboost_user` |
| `ALGORITHM` | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` |
| `ENVIRONMENT` | `production` |
| `ALLOWED_ORIGINS` | *(URL du frontend Static Web App)* |
| `APP_URL` | *(URL du frontend Static Web App)* |
| `MAX_FILE_SIZE_MB` | `5` |
| `UPLOAD_DIR` | `uploads` |

---

## Étape 6 — Frontend (Azure Static Web Apps)

1. Rechercher **"Static Web Apps"** → Créer
2. Configuration :
   - Nom : `jobboost-frontend`
   - Plan : Gratuit
   - Région : `West Europe`
   - Source : GitHub → connecter le compte → sélectionner le repo `PLD-SMART` branche `main`
   - Présélection build : `React`
   - Emplacement de l'application : `./frontend`
   - Emplacement de l'artefact : `dist`
3. Après déploiement → Variables d'environnement → Ajouter :
   - `VITE_API_URL` = `https://jobboost-backend.livelyplant-d357cb5a.francecentral.azurecontainerapps.io/api/v1`

> Note : `VITE_API_URL` est injecté au moment du build Vite. Ajoutez aussi une variable GitHub Actions / Repository variable nommée `VITE_API_URL` avec la même valeur, puis relancez le workflow pour reconstruire le frontend.

### Corriger le workflow GitHub Actions

Azure génère automatiquement `.github/workflows/azure-static-web-apps-*.yml`. Vérifier que `output_location` est bien `dist` et non `build` :

```yaml
output_location: "dist"
```

Le fichier `frontend/public/staticwebapp.config.json` doit aussi être présent dans le build. Il force Azure Static Web Apps à renvoyer `index.html` pour les routes React comme `/login`, `/register` ou `/dashboard` lorsqu'elles sont ouvertes directement ou après un refresh.

---

## Étape 7 — Migrations de la base de données

Créer et lancer un job de migration :

```bash
# Activer l'admin ACR pour l'authentification
az acr update --name jobboostregistry --admin-enabled true
ACR_PASSWORD=$(az acr credential show --name jobboostregistry --query "passwords[0].value" -o tsv)

# Créer le job
az containerapp job create \
  --name jobboost-migrate \
  --resource-group jobboost-rg \
  --environment jobboost-env \
  --image jobboostregistry.azurecr.io/jobboost-backend:v2 \
  --replica-timeout 300 \
  --replica-retry-limit 1 \
  --trigger-type Manual \
  --command "alembic" "upgrade" "head" \
  --registry-server jobboostregistry.azurecr.io \
  --registry-username jobboostregistry \
  --registry-password "$ACR_PASSWORD" \
  --env-vars \
    DATABASE_URL=secretref:db-url \
    SECRET_KEY=secretref:secret-key \
    MISTRAL_API_KEY=secretref:mistral-key \
  --secrets \
    "db-url=<DATABASE_URL>" \
    "secret-key=<SECRET_KEY>" \
    "mistral-key=<MISTRAL_API_KEY>"

# Lancer le job
az containerapp job start --name jobboost-migrate --resource-group jobboost-rg

# Vérifier le statut
az containerapp job execution show \
  --name jobboost-migrate \
  --resource-group jobboost-rg \
  --job-execution-name <NOM_EXECUTION> \
  --query "properties.status"
```

---

## Redéploiement après une modification

### Frontend — automatique ✅
Le frontend se redéploie automatiquement à chaque `git push origin main` via GitHub Actions. Rien à faire.

### Backend — manuel 🔧
Il faut rebuilder l'image Docker et mettre à jour le Container App. Incrémenter le tag à chaque fois (`v2` → `v3` → `v4`...) :

```bash
cd backend

# 1. Rebuilder et pusher l'image
docker buildx build --platform linux/amd64 --provenance=false \
  -t jobboostregistry.azurecr.io/jobboost-backend:v3 \
  --push .

# 2. Mettre à jour Azure
az containerapp update \
  --name jobboost-backend \
  --resource-group jobboost-rg \
  --image jobboostregistry.azurecr.io/jobboost-backend:v3
```

> Le déploiement prend 1-2 minutes. Suivre l'avancement dans le portail Azure → jobboost-backend → Révisions.

---

## URLs de production

| Service | URL |
|---|---|
| Frontend | https://red-sky-09b821f03.7.azurestaticapps.net |
| Backend API | https://jobboost-backend.livelyplant-d357cb5a.francecentral.azurecontainerapps.io |
| API Docs | https://jobboost-backend.livelyplant-d357cb5a.francecentral.azurecontainerapps.io/docs |

---

## Points importants

- Le crédit Azure ($200) expire dans **30 jours** — surveiller la consommation dans le portail
- Le frontend se redéploie automatiquement à chaque push sur `main`
- Pour redéployer le backend, rebuilder l'image Docker et mettre à jour le Container App
- Les secrets ne doivent jamais être commités dans le repo Git
