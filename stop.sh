#!/usr/bin/env bash
# Prépa Maths L1 — Arrêt des conteneurs (les données sont conservées)
cd "$(dirname "$0")"
echo "=== Arrêt de l'application ==="
docker compose down
echo "Application arrêtée. Vos données sont conservées."
