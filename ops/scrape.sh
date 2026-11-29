#!/usr/bin/env bash
# Dipanggil cron host tiap 30 menit. Output JSON hasil run masuk ke log.
set -euo pipefail
set -a; . "$(dirname "$0")/../.env"; set +a
echo "$(date -Is) $(curl -sS -m 300 -X POST -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:3200/api/internal/scrape)"
