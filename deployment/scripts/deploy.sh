#!/usr/bin/env bash
# HEROINE-EV production deployment orchestrator (runs on the VPS as the
# least-privilege deploy account).
#
# Order of operations:
#   1. preflight (host, identity, sudo, Node/Java, DB, disk)
#   2. artifact verification (release.json, frontend build, Java 21 jar)
#   3. Flyway migration safety gate (read-only; fails closed on pending/unknown)
#   4. verified pre-deployment PostgreSQL backup (non-zero + pg_restore -l)
#   5. atomic release activation (current symlink swap)
#   6. restart only heroine-ev-backend.service and heroine-ev-frontend.service
#   7. full health checks; on failure -> automatic rollback of the application
#      release only (the database is never rolled back or restored)
#   8. record last-good state, prune old managed releases
#
# Usage: deploy.sh --release-id <id> --sha <40hex> [--allow-pending <csv>] [--dry-run]

if [[ -n "${BASH_SOURCE[0]:-}" ]]; then
  HEROINE_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  # shellcheck source=lib/common.sh
  . "$HEROINE_SCRIPT_DIR/lib/common.sh"
fi

load_config

RELEASE_ID=""
RELEASE_SHA=""
ALLOW_PENDING=""
JAR_OVERRIDE=""

restart_services() {
  run_rw sudo -n /usr/bin/systemctl restart "$BACKEND_SERVICE" || { error "failed to restart $BACKEND_SERVICE"; return 1; }
  run_rw sudo -n /usr/bin/systemctl restart "$FRONTEND_SERVICE" || { error "failed to restart $FRONTEND_SERVICE"; return 1; }
  return 0
}

cleanup_incoming() {
  local dir
  dir="$(incoming_dir)/${RELEASE_ID}"
  if [[ -d "$dir" ]]; then
    info "removing staged incoming bundle $dir"
    rm -rf -- "$dir" 2>/dev/null || warn "could not remove incoming bundle $dir"
  fi
}

auto_rollback() {
  local previous="$1" reason="$2"
  if [[ -z "$previous" || "$previous" == "$RELEASE_ID" ]]; then
    error "no previous release recorded; automatic rollback not possible"
    return 1
  fi

  local -a args=(--release-id "$previous" --reason "$reason")
  if [[ -n "$ALLOW_PENDING" ]]; then
    args+=(--allow-schema-ahead)
  fi

  warn "triggering automatic application rollback to release '$previous' (database is NOT rolled back)"
  bash "${HEROINE_SCRIPT_DIR}/rollback.sh" "${args[@]}"
}

main() {
  local arg

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --release-id) RELEASE_ID="$2"; shift 2 ;;
      --sha) RELEASE_SHA="$2"; shift 2 ;;
      --allow-pending) ALLOW_PENDING="$2"; shift 2 ;;
      --jar) JAR_OVERRIDE="$2"; shift 2 ;;
      --dry-run) HEROINE_DRY_RUN=1; shift ;;
      --help|-h) sed -n '2,20p' "$0" 2>/dev/null; return 0 ;;
      *) die "unknown argument: $1" ;;
    esac
  done
  export HEROINE_DRY_RUN="${HEROINE_DRY_RUN:-0}"

  require_release_id "$RELEASE_ID"
  validate_sha "$RELEASE_SHA" || die "invalid release SHA: '${RELEASE_SHA}'"

  local started_at
  started_at="$(date +%s)"

  info "======================================================================"
  info "HEROINE-EV deployment: release=$RELEASE_ID sha=$RELEASE_SHA mode=$([[ "$HEROINE_DRY_RUN" == "1" ]] && echo dry-run || echo LIVE)"
  info "======================================================================"

  local release_dir jar
  release_dir="$(release_dir "$RELEASE_ID")"
  jar="${JAR_OVERRIDE:-$release_dir/backend/app.jar}"

  # Live deployments hold an exclusive lock for the whole run so two
  # deployments can never stage/activate/backup concurrently.
  if ! is_dry_run; then
    lock_acquire "$(state_dir)/deploy.lock"
    trap 'lock_release' EXIT
  fi

  # --- 1. preflight --------------------------------------------------------
  info "step 1/8: preflight"
  bash "${HEROINE_SCRIPT_DIR}/preflight.sh" || die "preflight failed; no changes were made"

  local active_release
  active_release="$(basename "$(readlink -f "$HEROINE_CURRENT_LINK" 2>/dev/null || true)")"
  if [[ "$active_release" == "$RELEASE_ID" ]]; then
    die "release '$RELEASE_ID' is already active; refusing to overwrite or re-deploy the active release"
  fi

  # --- 2. artifact verification -------------------------------------------
  info "step 2/8: artifact verification"
  if [[ -d "$release_dir" ]]; then
    bash "${HEROINE_SCRIPT_DIR}/check-artifacts.sh" \
      --dir "$release_dir" \
      --expected-release-id "$RELEASE_ID" \
      --expected-sha "$RELEASE_SHA" || die "artifact verification failed; no changes were made"
  elif is_dry_run; then
    info "[dry-run] release directory not staged on host ($release_dir); artifact verification runs on the CI runner in dry-run mode"
  else
    die "staged release directory missing: $release_dir"
  fi

  # --- 3. migration gate ---------------------------------------------------
  info "step 3/8: Flyway migration safety gate"
  local -a migration_args=(--jar "$jar")
  if [[ -n "$ALLOW_PENDING" ]]; then
    migration_args+=(--allow-pending "$ALLOW_PENDING")
  fi
  if [[ -f "$jar" ]]; then
    bash "${HEROINE_SCRIPT_DIR}/check-migrations.sh" "${migration_args[@]}" || die "migration gate failed; no changes were made"
  elif is_dry_run; then
    info "[dry-run] jar not present on host; migration gate runs on the CI runner in dry-run mode"
  else
    die "release jar missing: $jar"
  fi

  # --- 4. backup -----------------------------------------------------------
  info "step 4/8: pre-deployment PostgreSQL backup"
  local backup_path=""
  if is_dry_run; then
    bash "${HEROINE_SCRIPT_DIR}/backup-db.sh" --dry-run || die "backup dry-run failed"
  else
    backup_path="$(bash "${HEROINE_SCRIPT_DIR}/backup-db.sh")" || die "pre-deployment backup failed; deployment aborted before activation"
    [[ -n "$backup_path" && -s "$backup_path" ]] || die "backup script did not return a verified backup path; deployment aborted"
    info "pre-deployment backup: $backup_path"
  fi

  if is_dry_run; then
    info "[dry-run] plan: activate releases/$RELEASE_ID -> current"
    info "[dry-run] plan: sudo -n /usr/bin/systemctl restart $BACKEND_SERVICE && sudo -n /usr/bin/systemctl restart $FRONTEND_SERVICE"
    info "[dry-run] plan: health checks (activation, systemd, frontend HTTP, backend actuator/API, migration state, public HTTPS)"
    info "[dry-run] plan: on health failure -> automatic rollback to previous release; database untouched"
    info "[dry-run] plan: record last_good_release and prune managed releases (retention=$RELEASE_RETENTION)"
    info "[dry-run] deployment dry-run complete for release $RELEASE_ID; NO production changes were made"
    return 0
  fi

  local current_target current_name
  current_target="$(readlink -f "$HEROINE_CURRENT_LINK" 2>/dev/null || true)"
  [[ -n "$current_target" ]] && current_name="$(basename "$current_target")"
  if [[ "$current_name" == "$RELEASE_ID" ]]; then
    die "release '$RELEASE_ID' is already active; refusing to overwrite or re-deploy the active release"
  fi
  local previous="$current_name"

  # --- 5. activation -------------------------------------------------------
  info "step 5/8: activate release $RELEASE_ID"
  if ! bash "${HEROINE_SCRIPT_DIR}/activate.sh" --release-id "$RELEASE_ID"; then
    die "activation failed for release $RELEASE_ID"
  fi

  # --- 6. restart ----------------------------------------------------------
  info "step 6/8: restart HEROINE-EV services"
  if ! restart_services; then
    auto_rollback "$previous" "automatic rollback after failed service restart for release $RELEASE_ID"
    die "deployment FAILED during service restart; previous release restored (database untouched)"
  fi

  # --- 7. health -----------------------------------------------------------
  info "step 7/8: health checks"
  # Post-restart health requires the database to match the release jar exactly:
  # any migrations allowlisted for this deploy must have been applied by Flyway
  # during backend startup, otherwise the deployment fails and rolls back.
  local -a health_args=(--release-id "$RELEASE_ID" --jar "$jar")
  if ! bash "${HEROINE_SCRIPT_DIR}/health-check.sh" "${health_args[@]}"; then
    auto_rollback "$previous" "automatic rollback after failed health checks for release $RELEASE_ID"
    die "deployment FAILED health checks; automatic rollback to '${previous:-none}' attempted (database untouched)"
  fi

  # --- 8. success ----------------------------------------------------------
  info "step 8/8: record state and apply release retention"
  state_set last_good_release "$RELEASE_ID"
  state_set last_deploy_sha "$RELEASE_SHA"
  state_set last_deploy_at "$(date -u '+%Y-%m-%dT%H:%M:%SZ')"
  bash "${HEROINE_SCRIPT_DIR}/prune-releases.sh" || warn "release retention reported an error (deployment itself succeeded)"

  cleanup_incoming

  local finished_at
  finished_at="$(date +%s)"
  info "======================================================================"
  info "DEPLOYMENT SUCCESS release=$RELEASE_ID sha=$RELEASE_SHA previous=${previous:-none} backup=${backup_path:-none} duration=$((finished_at - started_at))s"
  info "======================================================================"

  lock_release
  trap - EXIT
  return 0
}


if [[ "${BASH_SOURCE[0]:-}" == "${0:-}" ]]; then
  main "$@"
fi
