#!/usr/bin/env bash
# HEROINE-EV post-deployment health checks.
#
# Verifies release activation, systemd process state, frontend HTTP + security
# headers, backend actuator + API, database migration state, and the public
# Nginx HTTPS path (resolved directly to loopback, independent of DNS).
#
# Read-only. Safe to run standalone after a manual operation.
# Usage: health-check.sh --release-id <id> [--jar <path>] [--allow-pending <csv>]

if [[ -n "${BASH_SOURCE[0]:-}" ]]; then
  HEROINE_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  # shellcheck source=lib/common.sh
  . "$HEROINE_SCRIPT_DIR/lib/common.sh"
fi

load_config

RELEASE_ID=""
JAR=""
ALLOW_PENDING=""
ALLOW_SCHEMA_AHEAD=0

check_activation() {
  local target
  target="$(readlink -f "$HEROINE_CURRENT_LINK" 2>/dev/null || true)"
  [[ "$target" == "$(release_dir "$RELEASE_ID")" ]]
}

check_service_active() {
  systemctl is-active --quiet "$1"
}

check_frontend_http() {
  local code
  code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 5 "http://127.0.0.1:${FRONTEND_PORT}/" 2>/dev/null || true)"
  [[ "$code" == "200" ]]
}

check_frontend_headers() {
  curl -fsSI --max-time 5 "http://127.0.0.1:${FRONTEND_PORT}/" 2>/dev/null \
    | tr -d '\r' \
    | grep -qi '^x-content-type-options:[[:space:]]*nosniff'
}

check_backend_health() {
  local body
  body="$(curl -sS --max-time 5 "http://127.0.0.1:${BACKEND_PORT}/actuator/health" 2>/dev/null || true)"
  [[ "$body" == *'"status":"UP"'* ]]
}

check_backend_api() {
  local code
  code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 5 "http://127.0.0.1:${BACKEND_PORT}/api/v1/vehicles" 2>/dev/null || true)"
  [[ "$code" == "200" ]]
}

check_database_migration_state() {
  local script_dir="${HEROINE_SCRIPT_DIR:-}"
  [[ -n "$script_dir" && -f "$script_dir/check-migrations.sh" ]] || return 1
  local -a args=(--jar "$JAR")
  if [[ -n "$ALLOW_PENDING" ]]; then
    args+=(--allow-pending "$ALLOW_PENDING")
  fi
  bash "$script_dir/check-migrations.sh" "${args[@]}" >/dev/null 2>&1
}

# Used only when an operator explicitly accepted a schema-ahead application
# rollback: verify that the database is reachable and its migration history is
# readable, without requiring it to match the older artifact's migration set.
check_database_reachable() {
  local script_dir="${HEROINE_SCRIPT_DIR:-}"
  [[ -n "$script_dir" && -f "$script_dir/check-migrations.sh" ]] || return 1
  bash "$script_dir/check-migrations.sh" --print-applied >/dev/null 2>&1
}

check_public_frontend() {
  local code
  code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 \
    --resolve "${NGINX_PUBLIC_HOST}:443:127.0.0.1" "https://${NGINX_PUBLIC_HOST}/" 2>/dev/null || true)"
  [[ "$code" == "200" ]]
}

check_public_api() {
  local code
  code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 \
    --resolve "${NGINX_PUBLIC_HOST}:443:127.0.0.1" "https://${NGINX_PUBLIC_HOST}/api/v1/vehicles" 2>/dev/null || true)"
  [[ "$code" == "200" ]]
}

wait_until() {
  local max_wait="$1" label="$2"
  shift 2

  local start now attempt=0
  start="$(date +%s)"

  while :; do
    attempt=$((attempt + 1))
    if "$@" >/dev/null 2>&1; then
      info "health ok: ${label} (attempt ${attempt})"
      return 0
    fi
    now="$(date +%s)"
    if (( now - start >= max_wait )); then
      error "health FAILED: ${label} after ${attempt} attempt(s) over $((now - start))s"
      "$@" 2>&1 | sed 's/^/  | /' >&2 || true
      return 1
    fi
    sleep "${HEALTH_INTERVAL_SECONDS:-2}"
  done
}

main() {
  local arg
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --release-id) RELEASE_ID="$2"; shift 2 ;;
      --jar) JAR="$2"; shift 2 ;;
      --allow-pending) ALLOW_PENDING="$2"; shift 2 ;;
      --allow-schema-ahead) ALLOW_SCHEMA_AHEAD=1; shift ;;
      --dry-run) HEROINE_DRY_RUN=1; shift ;;
      --help|-h) sed -n '2,10p' "$0" 2>/dev/null; return 0 ;;
      *) die "unknown argument: $1" ;;
    esac
  done
  export HEROINE_DRY_RUN="${HEROINE_DRY_RUN:-0}"

  require_var HEROINE_CURRENT_LINK HEROINE_RELEASES_DIR FRONTEND_PORT BACKEND_PORT NGINX_PUBLIC_HOST
  [[ -n "$RELEASE_ID" ]] || die "--release-id is required"
  [[ -n "$JAR" ]] || JAR="$(release_dir "$RELEASE_ID")/backend/app.jar"

  if is_dry_run; then
    info "[dry-run] would verify: activation($RELEASE_ID), services($FRONTEND_SERVICE, $BACKEND_SERVICE), frontend http://127.0.0.1:${FRONTEND_PORT}/, backend http://127.0.0.1:${BACKEND_PORT}/actuator/health, database migration state, public https://${NGINX_PUBLIC_HOST}/"
    return 0
  fi

  local failed=0

  info "health checks for release $RELEASE_ID (jar=$JAR)"

  wait_until "${ACTIVATION_HEALTH_MAX_WAIT_SECONDS:-10}" "current symlink -> releases/$RELEASE_ID" check_activation || failed=1
  wait_until "${SERVICE_HEALTH_MAX_WAIT_SECONDS:-30}" "systemd $BACKEND_SERVICE active" check_service_active "$BACKEND_SERVICE" || failed=1
  wait_until "${SERVICE_HEALTH_MAX_WAIT_SECONDS:-30}" "systemd $FRONTEND_SERVICE active" check_service_active "$FRONTEND_SERVICE" || failed=1
  wait_until "${FRONTEND_HEALTH_MAX_WAIT_SECONDS:-60}" "frontend HTTP 200" check_frontend_http || failed=1
  wait_until "${FRONTEND_HEALTH_MAX_WAIT_SECONDS:-60}" "frontend security headers (x-content-type-options: nosniff)" check_frontend_headers || failed=1
  wait_until "${BACKEND_HEALTH_MAX_WAIT_SECONDS:-150}" "backend /actuator/health status=UP" check_backend_health || failed=1
  wait_until "${BACKEND_HEALTH_MAX_WAIT_SECONDS:-150}" "backend /api/v1/vehicles 200" check_backend_api || failed=1
  if [[ "$ALLOW_SCHEMA_AHEAD" == "1" ]]; then
    wait_until "${DB_HEALTH_MAX_WAIT_SECONDS:-30}" "database reachable (schema-ahead rollback approved)" check_database_reachable || failed=1
  else
    wait_until "${DB_HEALTH_MAX_WAIT_SECONDS:-30}" "database migration state matches release jar" check_database_migration_state || failed=1
  fi
  wait_until "${PUBLIC_HEALTH_MAX_WAIT_SECONDS:-30}" "public Nginx HTTPS frontend 200" check_public_frontend || failed=1
  wait_until "${PUBLIC_HEALTH_MAX_WAIT_SECONDS:-30}" "public Nginx HTTPS API 200" check_public_api || failed=1

  if (( failed > 0 )); then
    die "health checks FAILED for release $RELEASE_ID"
  fi

  info "all health checks passed for release $RELEASE_ID"
  return 0
}

if [[ "${BASH_SOURCE[0]:-}" == "${0:-}" ]]; then
  main "$@"
fi
