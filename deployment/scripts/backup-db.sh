#!/usr/bin/env bash
# HEROINE-EV pre-deployment PostgreSQL backup.
#
# Creates a custom-format dump of heroine_ev_db only, verifies that it is
# non-empty and readable by pg_restore, records a sha256 sidecar, and applies
# count-based retention to previous pre-deploy dumps.
#
# Guarantees:
#   - Only the configured database (heroine_ev_db) is dumped.
#   - The backup is written to a temporary file and renamed only after it
#     passes verification; a failed backup never leaves a "valid-looking" file.
#   - A failed or empty backup aborts the deployment (fail closed).
#   - Other files in the backups directory (baseline dumps, nginx backups) are
#     never deleted.
#
# Usage: backup-db.sh [--dry-run]
# Stdout: absolute path of the verified backup file (live mode only).

if [[ -n "${BASH_SOURCE[0]:-}" ]]; then
  HEROINE_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  # shellcheck source=lib/common.sh
  . "$HEROINE_SCRIPT_DIR/lib/common.sh"
fi

load_config

BACKUP_PREFIX="heroine_ev_db_pre_deploy_"

prune_old_backups() {
  local keep="${BACKUP_RETENTION:-14}" count=0 file base
  local -a files=()

  while IFS= read -r file; do
    [[ -n "$file" ]] || continue
    files+=("$file")
  done < <(find "$HEROINE_BACKUPS_DIR" -maxdepth 1 -type f -name "${BACKUP_PREFIX}*.dump" -printf '%T@ %p\n' 2>/dev/null \
            | sort -rn | awk '{sub(/^[^ ]+ /, ""); print}')

  for file in "${files[@]}"; do
    count=$((count + 1))
    if (( count > keep )); then
      base="$file"
      info "retention: removing old pre-deploy backup $(basename "$base")"
      run_rw rm -f "$base" "${base}.sha256"
    fi
  done
}

verify_backup() {
  local file="$1"
  local bytes listing

  [[ -f "$file" ]] || { error "backup file missing: $file"; return 1; }

  bytes="$(file_size "$file" 2>/dev/null || echo 0)"
  if ! [[ "$bytes" =~ ^[0-9]+$ ]] || (( bytes < 4096 )); then
    error "backup verification failed: file is too small (${bytes} bytes)"
    return 1
  fi

  if ! listing="$(pg_restore -l "$file" 2>&1)"; then
    error "backup verification failed: pg_restore cannot read the archive"
    error "$listing"
    return 1
  fi

  local table_data_count
  table_data_count="$(grep -c ' TABLE DATA ' <<<"$listing" || true)"
  if ! [[ "$table_data_count" =~ ^[0-9]+$ ]] || (( table_data_count == 0 )); then
    error "backup verification failed: archive contains no TABLE DATA entries"
    return 1
  fi

  info "backup verified: $(basename "$file") (${bytes} bytes, ${table_data_count} table data entries readable by pg_restore)"
  return 0
}

main() {
  local arg
  for arg in "$@"; do
    case "$arg" in
      --dry-run) HEROINE_DRY_RUN=1 ;;
      --help|-h) sed -n '2,19p' "$0" 2>/dev/null; return 0 ;;
      *) die "unknown argument: $arg" ;;
    esac
  done
  export HEROINE_DRY_RUN="${HEROINE_DRY_RUN:-0}"

  require_var HEROINE_BACKUPS_DIR DB_HOST DB_PORT DB_NAME DB_BACKUP_ENV BACKUP_RETENTION
  require_cmd pg_dump pg_restore sha256sum node
  require_dir "$HEROINE_BACKUPS_DIR"
  load_db_backup_credentials || die "database backup credentials are not usable"

  local stamp final tmp
  stamp="$(date -u '+%Y%m%dT%H%M%SZ')"
  final="${HEROINE_BACKUPS_DIR}/${BACKUP_PREFIX}${stamp}.dump"
  tmp="${HEROINE_BACKUPS_DIR}/.tmp-${stamp}-$$.dump"

  if [[ -e "$final" ]]; then
    die "backup target already exists: $final"
  fi

  if is_dry_run; then
    info "[dry-run] would create PostgreSQL backup ${final} from database ${DB_NAME} using backup role ${DB_BACKUP_USER}"
    info "[dry-run] would verify non-zero size, pg_restore -l readability, TABLE DATA entries, and sha256 sidecar"
    info "[dry-run] would retain the newest ${BACKUP_RETENTION} pre-deploy backups (${BACKUP_PREFIX}*.dump)"
    return 0
  fi

  info "creating PostgreSQL backup of ${DB_NAME} at ${DB_HOST}:${DB_PORT} using role ${DB_BACKUP_USER}"

  if ! pg_dump -Fc -Z 6 --no-password --lock-wait-timeout=30s \
        -h "$DB_HOST" -p "$DB_PORT" -U "$DB_BACKUP_USER" -d "$DB_NAME" -f "$tmp"; then
    rm -f "$tmp" 2>/dev/null || true
    die "pg_dump failed; aborting before any release activation"
  fi

  if ! verify_backup "$tmp"; then
    rm -f "$tmp" 2>/dev/null || true
    die "backup verification failed; aborting before any release activation"
  fi

  chmod 600 "$tmp" || { rm -f "$tmp"; die "unable to set permissions on backup"; }
  mv -f "$tmp" "$final" || { rm -f "$tmp"; die "unable to finalize backup file"; }

  (cd "$HEROINE_BACKUPS_DIR" && sha256sum "$(basename "$final")" > "$(basename "$final").sha256" && chmod 600 "$(basename "$final").sha256") \
    || die "unable to write backup checksum sidecar"

  verify_backup "$final" || die "final backup verification failed"

  prune_old_backups

  printf '%s\n' "$final"
  return 0
}

if [[ "${BASH_SOURCE[0]:-}" == "${0:-}" ]]; then
  main "$@"
fi
