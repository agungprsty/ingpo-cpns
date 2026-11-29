#!/usr/bin/env bash
# Backup harian Postgres, simpan 7 hari. Restore:
#   gunzip -c FILE | docker compose exec -T db psql -U $POSTGRES_USER $POSTGRES_DB
set -euo pipefail
umask 077 # dump berisi email pengguna; hanya pemilik yang boleh membaca
DIR="$(cd "$(dirname "$0")/.." && pwd)"
set -a; . "$DIR/.env"; set +a
mkdir -p /opt/backup
docker compose -f "$DIR/compose.yml" exec -T db pg_dump -U "${POSTGRES_USER:-ingpo}" "${POSTGRES_DB:-ingpo}" | gzip > "/opt/backup/db-$(date +%F).sql.gz"
find /opt/backup -name 'db-*.sql.gz' -mtime +7 -delete
