#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${BACKUP_FILE:?Arsip terenkripsi}"
: "${AGE_IDENTITY:?File private identity age}"
: "${RESTORE_DATABASE:?Database kosong target restore}"
: "${RESTORE_FILES_DIR:?Direktori kosong untuk lampiran restore}"
: "${RESTORE_CONFIRM:?Isi RESTORE_CONFIRM=restore-terpisah}"
[[ "$RESTORE_CONFIRM" = restore-terpisah && "$RESTORE_DATABASE" = ut_portal_restore* ]] || { echo "Restore harus ke database terpisah berawalan ut_portal_restore."; exit 1; }
[[ "$RESTORE_DATABASE" =~ ^[a-z0-9_]+$ ]] || exit 1
mkdir -p "$RESTORE_FILES_DIR"
[[ -z "$(find "$RESTORE_FILES_DIR" -mindepth 1 -maxdepth 1 -print -quit)" ]] || { echo "Folder restore wajib kosong.";exit 1; }
temp_root=$(cd "${TMPDIR:-/tmp}" && pwd -P)
scratch=$(mktemp -d "$temp_root/ut-portal-restore.XXXXXXXX")
cleanup(){ case "$scratch" in "$temp_root"/ut-portal-restore.*) rm -rf -- "$scratch";; *) echo "Menolak cleanup path tak dikenal." >&2;;esac; }
trap cleanup EXIT
age -d -i "$AGE_IDENTITY" "$BACKUP_FILE" | tar -C "$scratch" -xf -
(cd "$scratch";sha256sum -c SHA256SUMS)
compose_args=(--env-file "${PORTAL_COMPOSE_ENV:-.env.production}" -f compose.yaml)
if [[ -n "${PORTAL_COMPOSE_OVERRIDE-compose.production.yaml}" ]];then compose_args+=(-f "${PORTAL_COMPOSE_OVERRIDE-compose.production.yaml}");fi
dc(){ docker compose "${compose_args[@]}" "$@"; }
dc exec -T db sh -c 'PGPASSWORD="$POSTGRES_PASSWORD" createdb -U "$POSTGRES_USER" "$1"' sh "$RESTORE_DATABASE"
dc exec -T db sh -c 'PGPASSWORD="$POSTGRES_PASSWORD" pg_restore -U "$POSTGRES_USER" --exit-on-error --no-owner -d "$1"' sh "$RESTORE_DATABASE" < "$scratch/database.dump"
tar -C "$RESTORE_FILES_DIR" -xzf "$scratch/files.tar.gz"
echo "Restore selesai di database/folder terpisah. Cocokkan SHA256 lampiran, jumlah transaksi, login dan izin sebelum cutover."
