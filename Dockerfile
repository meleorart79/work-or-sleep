# syntax=docker/dockerfile:1

# ============================================================
#  Prépa Maths L1 — Image de production (backend + front servi)
#  Build multi-étapes : front React -> venv Python -> runtime slim
# ============================================================

# ---------- Étape 1 : build du frontend React ----------
FROM node:20-alpine AS frontend
WORKDIR /fe
ENV REACT_APP_BACKEND_URL="" \
    CI=false \
    NODE_OPTIONS=--max-old-space-size=4096
# On copie tout le frontend (node_modules/build exclus via .dockerignore)
COPY frontend/ ./
# Installation + build AGNOSTIQUES au gestionnaire de paquets
# (fonctionne avec yarn.lock, package-lock.json, pnpm-lock.yaml, ou sans lockfile)
RUN corepack enable || true; \
    if [ -f yarn.lock ]; then \
      echo ">> yarn (frozen lockfile)"; \
      yarn install --frozen-lockfile --network-timeout 600000 && yarn build; \
    elif [ -f package-lock.json ]; then \
      echo ">> npm ci"; \
      npm ci && npm run build; \
    elif [ -f pnpm-lock.yaml ]; then \
      echo ">> pnpm (frozen lockfile)"; \
      pnpm install --frozen-lockfile && pnpm run build; \
    else \
      echo ">> aucun lockfile : yarn install"; \
      yarn install --network-timeout 600000 && yarn build; \
    fi

# ---------- Étape 2 : construction des dépendances Python ----------
FROM python:3.11-slim AS builder
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
COPY backend/requirements.txt /tmp/requirements.txt
RUN pip install --upgrade pip && pip install --no-cache-dir -r /tmp/requirements.txt

# ---------- Étape 3 : image runtime finale (légère) ----------
FROM python:3.11-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    PATH="/opt/venv/bin:$PATH" \
    WEBBUILD_DIR=/workorsleep/backend/webbuild
# Dépendances système minimales à l'exécution
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd -m appuser
WORKDIR /workorsleep/backend
# Environnement Python déjà construit
COPY --from=builder /opt/venv /opt/venv
# Code backend
COPY backend/*.py ./
# Front compilé, servi par FastAPI sur la même origine
COPY --from=frontend /fe/build ./webbuild
RUN MONGO_URL=mongodb://localhost:27017 DB_NAME=smoke python -c "import server"
USER appuser
EXPOSE 8001
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
    CMD curl -fsS http://localhost:8001/api/ || exit 1
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8001", "--workers", "1"]
