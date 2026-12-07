#!/usr/bin/env bash
# ============================================================
#  Prépa Maths L1 — Démarrage (Linux / macOS, Docker)
# ============================================================
set -e
cd "$(dirname "$0")"

if ! docker info >/dev/null 2>&1; then
  echo "[X] Docker n'est pas démarré ou pas installé."
  echo "    Installez Docker puis relancez ce script."
  exit 1
fi

if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "[i] Fichier .env créé depuis .env.example"
fi

echo "=== Construction et démarrage des conteneurs (patientez) ==="
docker compose up -d --build

APP_PORT=$(grep -E '^APP_PORT=' .env | cut -d= -f2)
APP_PORT=${APP_PORT:-8080}

echo "=== Attente du démarrage (http://localhost:${APP_PORT}) ==="
for i in $(seq 1 60); do
  if curl -s -o /dev/null "http://localhost:${APP_PORT}/api/"; then
    echo "[OK] Application prête : http://localhost:${APP_PORT}"
    (command -v xdg-open >/dev/null && xdg-open "http://localhost:${APP_PORT}") \
      || (command -v open >/dev/null && open "http://localhost:${APP_PORT}") || true
    exit 0
  fi
  sleep 3
done
echo "[!] Démarrage plus long que prévu. Vérifiez : docker compose logs -f"
