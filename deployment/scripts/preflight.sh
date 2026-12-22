#!/usr/bin/env bash
# HEROINE-EV production host preflight (read-only).
#
# Verifies that the host matches the Phase 50.3 target architecture before any
# release is staged, activated, or restarted. Every check here is read-only and
# therefore safe to run in dry-run mode.
#
# Usage: preflight.sh [--dry-run]

if [[ -n "${BASH_SOURCE[0]:-}" ]]; then
  HEROINE_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  # shellcheck source=lib/common.sh
  . "$HEROINE_SCRIPT_DIR/lib/common.sh"
fi

load_config

CHECKS_RUN=0
CHECKS_FAILED=0
WARNINGS=0

check() {
  local label="$1"
  shift
  CHECKS_RUN=$((CHECKS_RUN + 1))
  if "$@"; then
    info "ok    ${label}"
  else
    error "FAIL  ${label}"
    CHECKS_FAILED=$((CHECKS_FAILED + 1))
  fi
}

soft_check() {
  local label="$1"
  shift
  CHECKS_RUN=$((CHECKS_RUN + 1))
  if "$@"; then
    info "ok    ${label}"
  else
    warn "warn  ${label}"
    WARNINGS=$((WARNINGS + 1))
  fi
}

# --- Individual checks ------------------------------------------------------

check_platform() {
  [[ "$(uname -s)" == "Linux" ]]
}

check_bash() {
  [[ "${BASH_VERSINFO[0]:-0}" -ge 4 ]]
}

check_identity() {
  local user
  user="$(id -un)"

  if [[ "$user" == "root" ]]; then
    error "refusing to deploy as root; use the least-privilege '${HEROINE_DEPLOY_USER}' account"
    return 1
  fi

  if [[ "$user" != "$HEROINE_DEPLOY_USER" ]]; then
    error "unexpected deploy account '$user' (expected '$HEROINE_DEPLOY_USER')"
    return 1
  fi

  return 0
}

check_config() {
  require_var HEROINE_APP_ROOT HEROINE_RELEASES_DIR HEROINE_BACKUPS_DIR \
    HEROINE_DEPLOY_DIR HEROINE_CURRENT_LINK HEROINE_DEPLOY_USER HEROINE_APP_USER \
    FRONTEND_SERVICE BACKEND_SERVICE FRONTEND_PORT BACKEND_PORT \
    DB_HOST DB_PORT DB_NAME DB_BACKUP_USER \
    EXPECTED_SITE_URL EXPECTED_API_BASE_URL EXPECTED_PROTOTYPE_MODE \
    JAVA_MAJOR_REQUIRED RELEASE_RETENTION BACKUP_RETENTION
}

check_directories() {
  local dir
  for dir in "$HEROINE_APP_ROOT" "$HEROINE_RELEASES_DIR" "$HEROINE_BACKUPS_DIR" \
             "$HEROINE_DEPLOY_DIR" "$(state_dir)" "$(logs_dir)"; do
    [[ -d "$dir" ]] || { error "missing directory: $dir"; return 1; }
    [[ ! -L "$dir" ]] || { error "directory must not be a symlink: $dir"; return 1; }
  done

  [[ -w "$HEROINE_RELEASES_DIR" ]] || { error "releases directory not writable: $HEROINE_RELEASES_DIR"; return 1; }
  [[ -w "$HEROINE_BACKUPS_DIR" ]] || { error "backups directory not writable: $HEROINE_BACKUPS_DIR"; return 1; }
  [[ -w "$(dirname "$HEROINE_CURRENT_LINK")" ]] || { error "cannot update current symlink (parent not writable)"; return 1; }
  return 0
}

check_commands() {
  local missing=0 cmd
  for cmd in bash node tar sha256sum curl psql pg_dump pg_restore systemctl sudo java readlink stat awk sed grep; do
    if ! command -v "$cmd" >/dev/null 2>&1; then
      error "missing required command: $cmd"
      missing=1
    fi
  done
  [[ "$missing" -eq 0 ]]
}

check_sudo_rules() {
  local rules
  if ! rules="$(sudo -n -l 2>/dev/null)"; then
    error "passwordless sudo is not available for this account"
    return 1
  fi

  if grep -qE 'NOPASSWD:[[:space:]]*ALL' <<<"$rules"; then
    error "deploy account has unrestricted passwordless sudo; a narrow sudoers rule is required"
    return 1
  fi

  local unit
  for unit in "$FRONTEND_SERVICE" "$BACKEND_SERVICE"; do
    if ! grep -q -- "$unit" <<<"$rules"; then
      error "sudoers does not permit managing $unit"
      return 1
    fi
  done

  return 0
}

check_services_exist() {
  systemctl cat "$FRONTEND_SERVICE" >/dev/null 2>&1 || { error "unit not found: $FRONTEND_SERVICE"; return 1; }
  systemctl cat "$BACKEND_SERVICE" >/dev/null 2>&1 || { error "unit not found: $BACKEND_SERVICE"; return 1; }
  return 0
}

check_current_link() {
  local target
  [[ -L "$HEROINE_CURRENT_LINK" ]] || { error "current release symlink missing: $HEROINE_CURRENT_LINK"; return 1; }
  target="$(readlink -f "$HEROINE_CURRENT_LINK" 2>/dev/null || true)"
  [[ -n "$target" && -d "$target" ]] || { error "current release symlink is broken: $HEROINE_CURRENT_LINK"; return 1; }
  info "current release -> $target"
  return 0
}

check_node_runtime() {
  local version major minor
  version="$(node -v 2>/dev/null || true)"
  [[ "$version" =~ ^v([0-9]+)\.([0-9]+)\. ]] || { error "unable to determine Node.js version"; return 1; }
  major="${BASH_REMATCH[1]}"
  minor="${BASH_REMATCH[2]}"

  if (( major < NODE_MIN_MAJOR )) || { (( major == NODE_MIN_MAJOR )) && (( minor < NODE_MIN_MINOR )); }; then
    error "Node.js $version is below the Next.js runtime minimum v${NODE_MIN_MAJOR}.${NODE_MIN_MINOR}"
    return 1
  fi

  if (( major != NODE_PREFERRED_MAJOR )); then
    warn "Node.js $version differs from the repository-preferred major v${NODE_PREFERRED_MAJOR} (.nvmrc); runtime minimum is satisfied"
    WARNINGS=$((WARNINGS + 1))
  fi

  info "node runtime $version (min v${NODE_MIN_MAJOR}.${NODE_MIN_MINOR}, preferred v${NODE_PREFERRED_MAJOR})"
  return 0
}

check_java_runtime() {
  local raw major
  raw="$(java -version 2>&1 | head -n 1)"
  [[ "$raw" =~ \"([0-9]+) ]] || { error "unable to determine Java version: $raw"; return 1; }
  major="${BASH_REMATCH[1]}"
  if [[ "$major" != "$JAVA_MAJOR_REQUIRED" ]]; then
    error "Java $major detected but Java $JAVA_MAJOR_REQUIRED is required"
    return 1
  fi
  return 0
}

check_disk_space() {
  local available_kb
  available_kb="$(df -Pk "$HEROINE_APP_ROOT" 2>/dev/null | awk 'NR==2 {print $4}')"
  [[ "$available_kb" =~ ^[0-9]+$ ]] || { error "unable to read free disk space"; return 1; }
  local available_bytes=$((available_kb * 1024))
  if (( available_bytes < DB_MIN_FREE_BYTES )); then
    error "insufficient free disk space: ${available_bytes} bytes available, ${DB_MIN_FREE_BYTES} required"
    return 1
  fi
  info "free disk space: $((available_bytes / 1024 / 1024)) MiB"
  return 0
}

db_psql() {
  psql -X -q -v ON_ERROR_STOP=1 -h "$DB_HOST" -p "$DB_PORT" -U "$DB_BACKUP_USER" -d "$DB_NAME" -tAc "$1"
}

check_database() {
  load_db_backup_credentials || return 1

  local result
  result="$(db_psql "select current_database();" 2>&1)" || { error "database connection failed: $result"; return 1; }
  [[ "$result" == "$DB_NAME" ]] || { error "connected to '$result' instead of '$DB_NAME'"; return 1; }

  result="$(db_psql "select to_regclass('public.flyway_schema_history') is not null;" 2>&1)" \
    || { error "unable to inspect migration history: $result"; return 1; }
  [[ "$result" == "t" ]] || { error "flyway_schema_history not found in $DB_NAME"; return 1; }

  local rls
  rls="$(db_psql "select count(*) from pg_class where relrowsecurity;" 2>&1)" || true
  if [[ "$rls" =~ ^[0-9]+$ ]] && (( rls > 0 )); then
    warn "$rls table(s) use row-level security; the backup role needs BYPASSRLS for a complete dump"
    WARNINGS=$((WARNINGS + 1))
  fi

  return 0
}

check_backup_writable() {
  # Dry-run performs no writes on the production host: check permissions only.
  if is_dry_run; then
    [[ -w "$HEROINE_BACKUPS_DIR" ]]
    return $?
  fi
  local probe
  probe="$(mktemp "${HEROINE_BACKUPS_DIR}/.preflight-probe.XXXXXX" 2>/dev/null)" || {
    error "cannot create files in $HEROINE_BACKUPS_DIR"
    return 1
  }
  rm -f "$probe"
  return 0
}

check_public_endpoint() {
  local code
  code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 \
    --resolve "${NGINX_PUBLIC_HOST}:443:127.0.0.1" \
    "https://${NGINX_PUBLIC_HOST}/" 2>/dev/null || true)"
  [[ "$code" == "200" ]] || { error "public endpoint returned HTTP ${code:-none}"; return 1; }
  return 0
}

check_release_json_schema() {
  [[ "$HEROINE_DEPLOY_SCHEMA" -ge 1 ]]
}

# --- Entry point ------------------------------------------------------------

main() {
  local arg
  for arg in "$@"; do
    case "$arg" in
      --dry-run) HEROINE_DRY_RUN=1 ;;
      --help|-h) sed -n '2,12p' "$0" 2>/dev/null; return 0 ;;
      *) die "unknown argument: $arg" ;;
    esac
  done
  export HEROINE_DRY_RUN="${HEROINE_DRY_RUN:-0}"

  info "preflight start (mode=$([[ "$HEROINE_DRY_RUN" == "1" ]] && echo dry-run || echo live), host=$(hostname 2>/dev/null || echo unknown))"

  check "platform is Linux"                check_platform
  check "bash >= 4"                        check_bash
  check "deploy identity is not root"      check_identity
  check "configuration values present"     check_config
  check "directory layout"                 check_directories
  check "required commands available"      check_commands
  check "narrow passwordless sudo rules"   check_sudo_rules
  check "systemd units exist"              check_services_exist
  check "current release symlink"          check_current_link
  check "Node.js runtime"                  check_node_runtime
  check "Java runtime is 21"               check_java_runtime
  check "free disk space"                  check_disk_space
  check "database connectivity"            check_database
  check "backups directory writable"       check_backup_writable
  check "release metadata schema"          check_release_json_schema
  soft_check "public HTTPS endpoint"       check_public_endpoint

  info "preflight summary: ${CHECKS_RUN} checks, ${CHECKS_FAILED} failed, ${WARNINGS} warning(s)"

  if (( CHECKS_FAILED > 0 )); then
    die "preflight failed; refusing to continue"
  fi

  info "preflight passed"
  return 0
}

if [[ "${BASH_SOURCE[0]:-}" == "${0:-}" ]]; then
  main "$@"
fi
