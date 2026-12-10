#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
test "${DB_DATABASE:-ut_portal_test}" = ut_portal_test || { echo "Gunakan database ut_portal_test."; exit 1; }
vendor/bin/pint --test
php artisan test --compact
php artisan test tests/Concurrency --compact
npm run check
