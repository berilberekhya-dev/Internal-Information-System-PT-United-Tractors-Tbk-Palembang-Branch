#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${PORTAL_IMAGE:?Tentukan image app versi tetap}"
: "${PORTAL_WEB_IMAGE:?Tentukan image web versi tetap}"
[[ "$PORTAL_IMAGE" != *:latest && "$PORTAL_WEB_IMAGE" != *:latest ]] || { echo "Tag latest tidak boleh dipakai."; exit 1; }
export PORTAL_ENV_FILE=.env.production
dc(){ docker compose --env-file .env.production -f compose.yaml -f compose.production.yaml "$@"; }
dc config -q
dc up -d db
if dc ps --status running -q app | grep -q .; then bash scripts/backup.sh; fi
if dc ps --status running -q app | grep -q .; then
 dc exec -T app php artisan down --retry=60
 dc stop worker scheduler
fi
dc pull app web worker scheduler
dc run --rm app php artisan migrate --force
dc up -d --remove-orphans
dc exec -T app php artisan up
dc exec -T app php artisan queue:restart
: "${SMOKE_URL:?Isi URL HTTPS pilot}"
curl --fail --silent --show-error "$SMOKE_URL/health"
echo "Smoke test health selesai. Periksa login, foto privat dan modul dengan akun UAT."
