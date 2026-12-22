#!/usr/bin/env bash
# HEROINE-EV application rollback.
#
# Restores the PREVIOUS APPLICATION RELEASE ONLY: swaps the current symlink
# back to a known release directory, restarts only the two HEROINE-EV services,
# and runs the full health check.
#
# It NEVER:
#   - restores, migrates, or rewrites the production database
#   - touches OHO TECH, MECT, PostgreSQL server configuration, Nginx, DNS, or SSL
#   - deletes releases, backups, or logs
#
# If the database schema is ahead of the target release (i.e. newer migrations
# were already applied), the rollback refuses unless --allow-schema-ahead is
# supplied, because the older application may not understand the newer schema.
#
# Usage: rollback.sh --previous | --release-id <id> [--allow-schema-ahead] [--reason <text>] [--dry-run]

if [[ -n "${BASH_SOURCE[0]:-}" ]]; then
  HEROINE_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  # shellcheck source=lib/common.sh
  . "$HEROINE_SCRIPT_DIR/lib/common.sh"
fi

load_config

validate_release_name() {
  local name="${1:-}"
  [[ "$name" =~ ^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$ ]] || return 1
  [[ "$name" != *".."* ]] || return 1
  return 0
}

db_versions_for_jar() {
  local jar="$1" script_dir="${HEROINE_SCRIPT_DIR:-}"
  [[ -n "$script_dir" && -f "$script_dir/check-migrations.sh" ]] || return 1
  bash "$script_dir/check-migrations.sh" --print-jar "$jar" 2>/dev/null | awk -F '\t' 'NF >= 2 {print $1}' | sort -u
}

db_applied_versions() {
  local script_dir="${HEROINE_SCRIPT_DIR:-}"
  [[ -n "$script_dir" && -f "$script_dir/check-migrations.sh" ]] || return 1
  bash "$script_dir/check-migrations.sh" --print-applied 2>/dev/null | awk -F '\t' 'NF >= 2 {print $1}' | sort -u
}

check_schema_drift() {
  local target_jar="$1" allow_schema_ahead="$2"

  local jar_versions applied_versions ahead
  jar_versions="$(db_versions_for_jar "$target_jar")" \
    || { error "unable to read artifact migrations from $target_jar; refusing rollback"; return 1; }
  [[ -n "$jar_versions" ]] \
    || { error "artifact contains no migrations; refusing rollback"; return 1; }
  applied_versions="$(db_applied_versions)" \
    || { error "unable to read applied migrations from the database; refusing rollback"; return 1; }
  [[ -n "$applied_versions" ]] \
    || { error "database migration history is empty or unreadable; refusing rollback"; return 1; }

  ahead="$(comm -23 <(printf '%s\n' "$applied_versions" | sed '/^$/d') <(printf '%s\n' "$jar_versions" | sed '/^$/d') | sed '/^$/d')"

  if [[ -n "$ahead" ]]; then
    error "database has $(grep -c . <<<"$ahead") applied migration(s) not present in the rollback target: $(tr '\n' ' ' <<<"$ahead")"
    if [[ "$allow_schema_ahead" == "1" ]]; then
      warn "continuing with --allow-schema-ahead: the database is NOT modified, but the older application may be incompatible"
      return 0
    fi
    error "refusing to roll back to an application release older than the applied database schema"
    error "the database is never rolled back automatically; re-run with --allow-schema-ahead only after explicit owner approval"
    return 1
  fi

  return 0
}

main() {
  local target="" allow_schema_ahead=0 reason="manual rollback"

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --previous) target="$(state_get previous_release)"; shift ;;
      --release-id) target="$2"; shift 2 ;;
      --allow-schema-ahead) allow_schema_ahead=1; shift ;;
      --reason) reason="$2"; shift 2 ;;
      --dry-run) HEROINE_DRY_RUN=1; shift ;;
      --help|-h) sed -n '2,22p' "$0" 2>/dev/null; return 0 ;;
      *) die "unknown argument: $1" ;;
    esac
  done
  export HEROINE_DRY_RUN="${HEROINE_DRY_RUN:-0}"

  require_var HEROINE_RELEASES_DIR HEROINE_CURRENT_LINK HEROINE_DEPLOY_DIR FRONTEND_SERVICE BACKEND_SERVICE
  [[ -n "$target" ]] || die "no rollback target: pass --release-id <id> or ensure state/previous_release is recorded"
  validate_release_name "$target" || die "invalid rollback target name: '$target'"

  local target_dir
  target_dir="$(release_dir "$target")"
  [[ -d "$target_dir" ]] || die "rollback target release directory missing: $target_dir"
  [[ -f "$target_dir/backend/app.jar" ]] || die "rollback target jar missing: $target_dir/backend/app.jar"
  [[ -d "$target_dir/frontend" ]] || die "rollback target frontend missing: $target_dir/frontend"

  local current_target current_name
  current_target="$(readlink -f "$HEROINE_CURRENT_LINK" 2>/dev/null || true)"
  current_name="$(basename "${current_target:-}")"

  if [[ "$current_name" == "$target" ]]; then
    die "rollback target '$target' is already current"
  fi

  check_schema_drift "$target_dir/backend/app.jar" "$allow_schema_ahead" || die "schema drift check failed"

  info "ROLLBACK ${reason}: ${current_name:-none} -> ${target} (application release only; database untouched)"

  # Record the failed release so an explicit forward rollback is possible.
  # previous_release points at the failed release after a rollback completes.
  if [[ -n "$current_name" ]] && validate_release_name "$current_name"; then
    state_set rollback_from "$current_name"
    state_set previous_release "$current_name"
  fi
  state_set current_release "$target"

  atomic_symlink "releases/$target" "$HEROINE_CURRENT_LINK" || die "failed to update current symlink"

  info "restarting only HEROINE-EV services"
  run_rw sudo -n /usr/bin/systemctl restart "$BACKEND_SERVICE" || die "failed to restart $BACKEND_SERVICE"
  run_rw sudo -n /usr/bin/systemctl restart "$FRONTEND_SERVICE" || die "failed to restart $FRONTEND_SERVICE"

  if is_dry_run; then
    info "[dry-run] would run health checks against $target; database is NOT rolled back"
    return 0
  fi

  local script_dir="${HEROINE_SCRIPT_DIR:-}"
  local -a health_args=(--release-id "$target")
  if [[ "$allow_schema_ahead" == "1" ]]; then
    health_args+=(--allow-schema-ahead)
  fi
  if ! bash "$script_dir/health-check.sh" "${health_args[@]}"; then
    die "rollback activation health checks failed for '$target' (database was not modified)"
  fi

  state_set rollback_target "$target"
  state_set last_rollback_at "$(date -u '+%Y-%m-%dT%H:%M:%SZ')"

  info "rollback complete: release $target is active"
  info "database: NOT modified (application rollback does not revert Flyway migrations)"
  return 0
}

if [[ "${BASH_SOURCE[0]:-}" == "${0:-}" ]]; then
  main "$@"
fi
