#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${BACKUP_DIR:?Lokasi backup terpisah wajib ditentukan}"
: "${AGE_RECIPIENT:?Isi public recipient age}"
command -v age >/dev/null
mkdir -p "$BACKUP_DIR";chmod 700 "$BACKUP_DIR"
BACKUP_DIR=$(cd "$BACKUP_DIR" && pwd -P)
retention=${BACKUP_RETENTION_DAYS:-30}
[[ "$retention" =~ ^[1-9][0-9]*$ ]] || { echo "Retensi harus hari positif." >&2;exit 1; }
compose_args=(--env-file "${PORTAL_COMPOSE_ENV:-.env.production}" -f compose.yaml)
if [[ -n "${PORTAL_COMPOSE_OVERRIDE-compose.production.yaml}" ]];then compose_args+=(-f "${PORTAL_COMPOSE_OVERRIDE-compose.production.yaml}");fi
dc(){ docker compose "${compose_args[@]}" "$@"; }
running_services=()
while IFS= read -r service;do case "$service" in app|worker|scheduler) running_services+=("$service");;esac;done < <(dc ps --status running --services)
[[ " ${running_services[*]} " = *" app "* ]] || { echo "Aplikasi harus berjalan sebelum backup terkoordinasi." >&2;exit 1; }
maintenance_was_set=0
if dc exec -T app test -f storage/framework/down;then maintenance_was_set=1;fi
scratch=$(mktemp -d "$BACKUP_DIR/.portal-backup.XXXXXXXX")
cleanup(){
 local result=$?
 trap - EXIT
 case "$scratch" in "$BACKUP_DIR"/.portal-backup.*) rm -rf -- "$scratch";; *) echo "Menolak cleanup path tak dikenal." >&2;result=1;;esac
 dc start --wait --wait-timeout 60 "${running_services[@]}" >/dev/null || result=1
 if [[ "$maintenance_was_set" = 0 ]];then dc exec -T app php artisan up >/dev/null || result=1;fi
 exit "$result"
}
trap cleanup EXIT
dc exec -T app php artisan down --retry=60
# Stop menunggu request/job aktif selesai; seluruh penulis transaksi dihentikan.
dc stop app worker scheduler
dc exec -T db sh -c 'PGPASSWORD="$POSTGRES_PASSWORD" pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$scratch/database.dump"
# Lewati entrypoint aplikasi agar stdout hanya berisi arsip, bukan log optimize.
dc run --rm -T --no-deps --entrypoint tar --user www-data app -C storage/app -czf - private > "$scratch/files.tar.gz"
date -u +%FT%TZ > "$scratch/created-at.txt"
(cd "$scratch";sha256sum database.dump files.tar.gz created-at.txt > SHA256SUMS)
archive="$BACKUP_DIR/portal-$(date -u +%Y%m%dT%H%M%SZ)-${scratch##*.}.tar.age"
tar -C "$scratch" -cf - database.dump files.tar.gz created-at.txt SHA256SUMS | age -r "$AGE_RECIPIENT" -o "$archive"
chmod 600 "$archive"
archive_hash=$(sha256sum "$archive");archive_hash=${archive_hash%% *}
printf '{"status":"completed","completed_at":"%s","archive_sha256":"%s","scope":"encrypted-archive"}' "$(date -u +%FT%TZ)" "$archive_hash" | dc run --rm -T --no-deps --entrypoint php --user www-data app -r '$m=stream_get_contents(STDIN); $p="storage/app/private/operations"; if(!is_dir($p))mkdir($p,0770,true); if(file_put_contents($p."/backup-status.json",$m)===false)exit(1);'
find "$BACKUP_DIR" -maxdepth 1 -type f -name 'portal-*.tar.age' -mtime +"$((retention-1))" -delete
echo "Backup terenkripsi: $archive"
