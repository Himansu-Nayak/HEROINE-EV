#!/usr/bin/env bash
# HEROINE-EV deployment shared library.
#
# Sourced by every deployment script. Contains logging, configuration loading,
# dry-run helpers, release-id validation, JSON readers, and locking.
#
# This library deliberately does NOT enable `set -e`: deployment steps handle
# failures explicitly so that a failed step can trigger a controlled rollback
# instead of an unhandled abort.

if [[ -n "${HEROINE_COMMON_LOADED:-}" ]]; then
  return 0 2>/dev/null || exit 0
fi
HEROINE_COMMON_LOADED=1

set -uo pipefail
umask 022

readonly HEROINE_DEPLOY_SCHEMA=1

# --- Logging ----------------------------------------------------------------

ts() { date -u '+%Y-%m-%dT%H:%M:%SZ'; }

_log() {
  local level="$1"
  shift
  printf '%s %-5s %s\n' "$(ts)" "$level" "$*" >&2
}

info()  { _log INFO  "$@"; }
warn()  { _log WARN  "$@"; }
error() { _log ERROR "$@"; }
die()   { _log ERROR "$@"; exit 1; }

# --- Dry-run aware execution ------------------------------------------------

is_dry_run() { [[ "${HEROINE_DRY_RUN:-0}" == "1" ]]; }

# Execute a read-only command in both dry-run and live mode.
run_ro() {
  printf '%s %-5s + %s\n' "$(ts)" RUN "$*" >&2
  "$@"
}

# Execute a state-changing command only in live mode.
run_rw() {
  if is_dry_run; then
    printf '%s %-5s [dry-run] %s\n' "$(ts)" PLAN "$*" >&2
    return 0
  fi
  printf '%s %-5s + %s\n' "$(ts)" RUN "$*" >&2
  "$@"
}

# --- Assertions -------------------------------------------------------------

require_cmd() {
  local missing=0 cmd
  for cmd in "$@"; do
    if ! command -v "$cmd" >/dev/null 2>&1; then
      error "required command not found: $cmd"
      missing=1
    fi
  done
  [[ "$missing" -eq 0 ]] || die "missing required commands"
}

require_var() {
  local name
  for name in "$@"; do
    if [[ -z "${!name:-}" ]]; then
      die "required configuration value is empty: $name"
    fi
  done
}

require_dir() {
  [[ -d "$1" ]] || die "required directory missing: $1"
}

require_file() {
  [[ -f "$1" ]] || die "required file missing: $1"
}

# --- Configuration ----------------------------------------------------------

load_config() {
  if [[ -n "${HEROINE_CONFIG_LOADED:-}" ]]; then
    return 0
  fi

  local candidate
  local candidates=()
  [[ -n "${HEROINE_CONFIG_FILE:-}" ]] && candidates+=("$HEROINE_CONFIG_FILE")
  [[ -n "${HEROINE_SCRIPT_DIR:-}" ]] && candidates+=("${HEROINE_SCRIPT_DIR}/config/deploy.env" "${HEROINE_SCRIPT_DIR}/../config/deploy.env")
  candidates+=("/opt/heroine-ev/deploy/config.env")

  for candidate in "${candidates[@]}"; do
    if [[ -f "$candidate" ]]; then
      set -a
      # shellcheck disable=SC1090
      . "$candidate"
      set +a
      HEROINE_CONFIG_LOADED=1
      HEROINE_CONFIG_PATH="$candidate"
      return 0
    fi
  done

  die "deployment configuration not found (looked for: ${candidates[*]})"
}

# --- Release identifiers ----------------------------------------------------

# Release IDs are `<UTC timestamp>Z-<12 hex chars of the commit SHA>`.
# Anything else (path separators, dots, spaces, shell metacharacters) is
# rejected so a release ID can never escape the releases directory.
validate_release_id() {
  local id="${1:-}"
  [[ "$id" =~ ^[0-9]{8}T[0-9]{6}Z-[0-9a-f]{12}$ ]] || return 1
  return 0
}

require_release_id() {
  validate_release_id "${1:-}" || die "invalid release id: '${1:-}' (expected YYYYMMDDTHHMMSSZ-<12 hex>)"
}

validate_sha() {
  [[ "${1:-}" =~ ^[0-9a-f]{40}$ ]] || return 1
  return 0
}

validate_sha256() {
  [[ "${1:-}" =~ ^[0-9a-f]{64}$ ]] || return 1
  return 0
}

# --- JSON helpers -----------------------------------------------------------

# json_get <file> <dotted.key> ; prints empty string when absent.
json_get() {
  node -e '
    const fs = require("node:fs");
    let data;
    try {
      data = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    } catch {
      process.stdout.write("\n");
      process.exit(0);
    }
    let current = data;
    for (const part of process.argv[2].split(".")) {
      if (current && typeof current === "object" && Object.prototype.hasOwnProperty.call(current, part)) {
        current = current[part];
      } else {
        process.stdout.write("\n");
        process.exit(0);
      }
    }
    if (typeof current === "boolean") process.stdout.write(current ? "true" : "false");
    else if (current === null || current === undefined) process.stdout.write("");
    else process.stdout.write(String(current));
    process.stdout.write("\n");
  ' "$1" "$2"
}

# --- Filesystem helpers -----------------------------------------------------

# Atomic symlink swap: ln -sfn into a temp name, then rename over the target.
# A plain `ln -sfn` can briefly leave no symlink; rename(2) is atomic.
atomic_symlink() {
  local target="$1" link="$2" tmp
  tmp="${link}.tmp.$$"
  run_rw ln -sfn "$target" "$tmp" || return 1
  run_rw mv -Tf "$tmp" "$link" || { rm -f "$tmp" 2>/dev/null || true; return 1; }
  return 0
}

file_sha256() {
  sha256sum "$1" | awk '{print $1}'
}

# Load the least-privilege PostgreSQL backup credentials. The file must not be
# readable by group or world. Exports PGPASSWORD and DB_BACKUP_USER.
load_db_backup_credentials() {
  local file="${DB_BACKUP_ENV:-}" mode

  [[ -n "$file" ]] || { error "DB_BACKUP_ENV is not configured"; return 1; }
  [[ -f "$file" ]] || { error "database backup credentials file missing: $file"; return 1; }

  mode="$(stat -c '%a' "$file" 2>/dev/null || echo '')"
  case "$mode" in
    *00) : ;;
    *) error "credentials file $file must not be group/world readable (mode ${mode:-unknown})"; return 1 ;;
  esac

  set -a
  # shellcheck disable=SC1090
  . "$file"
  set +a

  [[ -n "${PGPASSWORD:-}" ]] || { error "PGPASSWORD missing from $file"; return 1; }
  [[ -n "${DB_BACKUP_USER:-}" ]] || { error "DB_BACKUP_USER missing from $file"; return 1; }

  export PGPASSWORD DB_BACKUP_USER
  return 0
}

file_size() {
  stat -c '%s' "$1"
}

# --- Locking ----------------------------------------------------------------

LOCK_DIR=""

lock_acquire() {
  local lock_dir="$1" holder=""

  mkdir -p "$(dirname "$lock_dir")" || die "unable to create lock parent for $lock_dir"

  if mkdir "$lock_dir" 2>/dev/null; then
    printf '%s\n' "$$" > "$lock_dir/pid"
    LOCK_DIR="$lock_dir"
    info "acquired deployment lock $lock_dir (pid $$)"
    return 0
  fi

  [[ -f "$lock_dir/pid" ]] && holder="$(cat "$lock_dir/pid" 2>/dev/null || true)"

  if [[ -n "$holder" ]] && kill -0 "$holder" 2>/dev/null; then
    die "another deployment is in progress (pid $holder, lock $lock_dir)"
  fi

  warn "removing stale deployment lock $lock_dir (pid ${holder:-unknown})"
  rm -rf "$lock_dir" || die "unable to remove stale lock $lock_dir"
  mkdir "$lock_dir" 2>/dev/null || die "unable to acquire deployment lock $lock_dir"
  printf '%s\n' "$$" > "$lock_dir/pid"
  LOCK_DIR="$lock_dir"
  info "acquired deployment lock $lock_dir (pid $$)"
}

lock_release() {
  if [[ -n "${LOCK_DIR:-}" ]]; then
    rm -rf "$LOCK_DIR" 2>/dev/null || true
    info "released deployment lock $LOCK_DIR"
    LOCK_DIR=""
  fi
}

# --- Derived paths ----------------------------------------------------------

state_dir()  { printf '%s/state' "$HEROINE_DEPLOY_DIR"; }
logs_dir()   { printf '%s/logs' "$HEROINE_DEPLOY_DIR"; }
incoming_dir() { printf '%s/incoming' "$HEROINE_DEPLOY_DIR"; }
release_dir() { printf '%s/%s' "$HEROINE_RELEASES_DIR" "$1"; }

state_get() {
  local key="$1" file
  file="$(state_dir)/$key"
  [[ -f "$file" ]] && cat "$file" 2>/dev/null || true
}

state_set() {
  local key="$1" value="$2"
  run_rw mkdir -p "$(state_dir)"
  if is_dry_run; then
    printf '%s %-5s [dry-run] state %s=%s\n' "$(ts)" PLAN "$key" "$value" >&2
    return 0
  fi
  printf '%s\n' "$value" > "$(state_dir)/$key.tmp"
  mv -f "$(state_dir)/$key.tmp" "$(state_dir)/$key"
}
