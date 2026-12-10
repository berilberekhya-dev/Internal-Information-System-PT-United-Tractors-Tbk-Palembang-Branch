#!/bin/sh
set -eu
if [ "${APP_ENV:-production}" != local ] && [ "${PORTAL_DEMO_MODE:-false}" = true ]; then
 echo "Demo harus dinonaktifkan di server." >&2; exit 1
fi
mkdir -p storage/app/private storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs
chown -R www-data:www-data storage bootstrap/cache
gosu www-data php artisan optimize
if [ "$1" = php-fpm ]; then exec docker-php-entrypoint "$@"; fi
exec gosu www-data "$@"
