#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."
DB=$(grep -E '^DB_NAME=' .env 2>/dev/null | cut -d= -f2); DB=${DB:-work_or_sleep}
docker compose exec -T mongo mongorestore --archive --gzip --drop \
  --nsFrom "${DB}.*" --nsTo "${DB}_test.*" < "$1"
docker compose exec -T mongo mongosh --quiet --eval "db.getSiblingDB('${DB}_test').getCollectionNames()"