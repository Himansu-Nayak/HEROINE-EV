#!/usr/bin/env bash
# HEROINE-EV Flyway migration safety gate.
#
# Compares the migrations bundled in a release jar with the applied migrations
# recorded in the production database. Fails closed when:
#   - any applied migration is marked failed
#   - the database contains migrations that are not in the artifact (drift/downgrade)
#   - the artifact contains pending migrations that were not explicitly allowlisted
#   - a migration description differs for an already-applied version
#
# Modes (all read-only):
#   check-migrations.sh --jar <jar> [--allow-pending <csv>]
#   check-migrations.sh --print-jar <jar>
#   check-migrations.sh --print-applied
#
# This script never executes a migration and never modifies the database.

if [[ -n "${BASH_SOURCE[0]:-}" ]]; then
  HEROINE_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  # shellcheck source=lib/common.sh
  . "$HEROINE_SCRIPT_DIR/lib/common.sh"
fi

load_config

jar_helper_path() {
  local script_dir="${HEROINE_SCRIPT_DIR:-}"
  if [[ -n "$script_dir" && -f "${script_dir}/lib/jar.mjs" ]]; then
    printf '%s' "${script_dir}/lib/jar.mjs"
    return 0
  fi
  return 1
}

print_jar_migrations() {
  local helper
  helper="$(jar_helper_path)" || { error "deployment lib/jar.mjs not found"; return 1; }
  node "$helper" migrations "$1"
}

print_applied_migrations() {
  load_db_backup_credentials || return 1

  psql -X -q -v ON_ERROR_STOP=1 -h "$DB_HOST" -p "$DB_PORT" -U "$DB_BACKUP_USER" -d "$DB_NAME" \
    -tA -F $'\t' -c "select version, description, success from flyway_schema_history order by installed_rank;"
}

normalize_description() {
  printf '%s' "$1" | tr '_' ' ' | tr '[:upper:]' '[:lower:]'
}

check_migrations() {
  local jar="$1" allow_pending_csv="${2:-}"

  require_file "$jar"

  local jar_rows applied_rows
  jar_rows="$(print_jar_migrations "$jar" 2>&1)" || die "unable to read migrations from jar: $jar_rows"
  [[ -n "$jar_rows" ]] || die "artifact contains no Flyway migrations"

  applied_rows="$(print_applied_migrations 2>&1)" || die "unable to read flyway_schema_history: $applied_rows"

  local failed_rows
  failed_rows="$(awk -F '\t' '$3 != "t" && $1 != "" {print $1}' <<<"$applied_rows")"
  if [[ -n "$failed_rows" ]]; then
    die "flyway_schema_history contains failed migration(s): $(tr '\n' ' ' <<<"$failed_rows")"
  fi

  local jar_versions applied_versions
  jar_versions="$(awk -F '\t' 'NF >= 2 {print $1}' <<<"$jar_rows")"
  applied_versions="$(awk -F '\t' 'NF >= 2 {print $1}' <<<"$applied_rows")"

  local jar_sorted applied_sorted
  jar_sorted="$(printf '%s\n' "$jar_versions" | sed '/^$/d' | sort -u)"
  applied_sorted="$(printf '%s\n' "$applied_versions" | sed '/^$/d' | sort -u)"

  local missing pending
  missing="$(comm -23 <(printf '%s\n' "$applied_sorted") <(printf '%s\n' "$jar_sorted") | sed '/^$/d')"
  pending="$(comm -13 <(printf '%s\n' "$applied_sorted") <(printf '%s\n' "$jar_sorted") | sed '/^$/d')"

  # Description drift on shared versions is a validation failure waiting to happen.
  local version jar_desc applied_desc mismatch=""
  while IFS=$'\t' read -r version jar_desc; do
    [[ -n "$version" ]] || continue
    applied_desc="$(awk -F '\t' -v v="$version" '$1 == v {print $2; exit}' <<<"$applied_rows")"
    [[ -n "$applied_desc" ]] || continue
    if [[ "$(normalize_description "$jar_desc")" != "$(normalize_description "$applied_desc")" ]]; then
      mismatch="${mismatch}${version} (db='${applied_desc}', jar='${jar_desc}') "
    fi
  done <<<"$jar_rows"

  if [[ -n "$mismatch" ]]; then
    die "migration description mismatch between database and artifact: $mismatch"
  fi

  if [[ -n "$missing" ]]; then
    error "database has applied migrations that are missing from the artifact:"
    sed 's/^/  - V/' <<<"$missing" >&2
    die "refusing to continue: possible downgrade or wrong database target"
  fi

  local applied_count jar_count
  applied_count="$(grep -c . <<<"$applied_sorted")"
  jar_count="$(grep -c . <<<"$jar_sorted")"

  if [[ -z "$pending" ]]; then
    info "migration gate: database is current (applied=$applied_count, artifact=$jar_count, pending=0)"
    return 0
  fi

  local pending_sorted
  pending_sorted="$(printf '%s\n' "$pending" | sort -u)"

  if [[ -z "$allow_pending_csv" ]]; then
    error "pending Flyway migrations detected in artifact but not applied in database:"
    sed 's/^/  - V/' <<<"$pending_sorted" >&2
    die "failing closed: pending migrations require explicit owner approval (--allow-pending <csv>)"
  fi

  local allowed_sorted
  allowed_sorted="$(tr ',' '\n' <<<"$allow_pending_csv" | sed 's/^[[:space:]]*//; s/[[:space:]]*$//' | sed '/^$/d' | sort -u)"

  if [[ "$allowed_sorted" != "$pending_sorted" ]]; then
    error "pending migrations: $(tr '\n' ' ' <<<"$pending_sorted")"
    error "allowlist supplied: $(tr '\n' ' ' <<<"$allowed_sorted")"
    die "refusing to continue: the allowlist must exactly match the pending migrations"
  fi

  warn "migration gate: explicitly approved pending migrations will be applied on backend start: $(tr '\n' ' ' <<<"$pending_sorted")"
  info "migration gate: database applied=$applied_count artifact=$jar_count pending_approved=$(grep -c . <<<"$pending_sorted")"
  return 0
}

main() {
  local mode="check" jar="" allow_pending=""

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --jar) jar="$2"; shift 2 ;;
      --allow-pending) allow_pending="$2"; shift 2 ;;
      --print-jar) mode="print-jar"; jar="$2"; shift 2 ;;
      --print-applied) mode="print-applied"; shift ;;
      --dry-run) HEROINE_DRY_RUN=1; shift ;;
      --help|-h) sed -n '2,17p' "$0" 2>/dev/null; return 0 ;;
      *) die "unknown argument: $1" ;;
    esac
  done
  export HEROINE_DRY_RUN="${HEROINE_DRY_RUN:-0}"

  case "$mode" in
    print-jar)
      require_file "$jar"
      print_jar_migrations "$jar"
      ;;
    print-applied)
      print_applied_migrations
      ;;
    check)
      [[ -n "$jar" ]] || die "--jar is required"
      check_migrations "$jar" "$allow_pending"
      ;;
    *)
      die "unknown mode: $mode"
      ;;
  esac
}

if [[ "${BASH_SOURCE[0]:-}" == "${0:-}" ]]; then
  main "$@"
fi
