#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."
DB=$(grep -E '^DB_NAME=' .env 2>/dev/null | cut -d= -f2); DB=${DB:-work_or_sleep}
mkdir -p backups
OUT="backups/${DB}-$(date +%Y%m%d-%H%M%S).archive.gz"
docker compose exec -T mongo mongodump --db "$DB" --archive --gzip > "$OUT"
echo "Backup: $OUT (DB: $DB)"