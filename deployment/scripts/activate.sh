#!/usr/bin/env bash
# HEROINE-EV release activation.
#
# Atomically points /opt/heroine-ev/current at releases/<release-id> and records
# the previous and current release identifiers in the deploy state directory.
# It does not restart services; deploy.sh orchestrates restart + health check.
#
# Usage: activate.sh --release-id <id> [--dry-run]

if [[ -n "${BASH_SOURCE[0]:-}" ]]; then
  HEROINE_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  # shellcheck source=lib/common.sh
  . "$HEROINE_SCRIPT_DIR/lib/common.sh"
fi

load_config

# Release names already present on the host (legacy rc1/phase48 dirs) use a
# looser pattern than new release IDs. Path traversal is still rejected.
validate_release_name() {
  local name="${1:-}"
  [[ "$name" =~ ^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$ ]] || return 1
  [[ "$name" != *".."* ]] || return 1
  return 0
}

verify_release_dir() {
  local id="$1" dir
  dir="$(release_dir "$id")"

  [[ -d "$dir" && ! -L "$dir" ]] || { error "release directory missing: $dir"; return 1; }
  [[ -f "$dir/backend/app.jar" ]] || { error "release jar missing: $dir/backend/app.jar"; return 1; }
  [[ -d "$dir/frontend" ]] || { error "release frontend directory missing: $dir/frontend"; return 1; }

  if [[ -f "$dir/release.json" ]]; then
    local recorded
    recorded="$(json_get "$dir/release.json" release_id)"
    [[ "$recorded" == "$id" ]] || { error "release.json release_id '$recorded' does not match directory '$id'"; return 1; }
  fi

  if [[ ! -s "$dir/frontend/.next/BUILD_ID" && ! -d "$dir/frontend/.next" ]]; then
    error "release frontend build missing in $dir/frontend/.next"
    return 1
  fi

  return 0
}

main() {
  local release_id=""

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --release-id) release_id="$2"; shift 2 ;;
      --dry-run) HEROINE_DRY_RUN=1; shift ;;
      --help|-h) sed -n '2,10p' "$0" 2>/dev/null; return 0 ;;
      *) die "unknown argument: $1" ;;
    esac
  done
  export HEROINE_DRY_RUN="${HEROINE_DRY_RUN:-0}"

  require_var HEROINE_APP_ROOT HEROINE_RELEASES_DIR HEROINE_CURRENT_LINK HEROINE_DEPLOY_DIR
  [[ -n "$release_id" ]] || die "--release-id is required"
  validate_release_name "$release_id" || die "invalid release name: '$release_id'"

  verify_release_dir "$release_id" || die "release directory verification failed"

  local target current_target current_name
  target="$(release_dir "$release_id")"

  if [[ -L "$HEROINE_CURRENT_LINK" ]]; then
    current_target="$(readlink -f "$HEROINE_CURRENT_LINK" 2>/dev/null || true)"
    [[ -n "$current_target" ]] && current_name="$(basename "$current_target")"
  fi

  if [[ "$current_name" == "$release_id" ]]; then
    die "release '$release_id' is already active; refusing to re-activate"
  fi

  info "activating release $release_id (previous: ${current_name:-none})"

  if [[ -n "$current_name" ]] && validate_release_name "$current_name"; then
    state_set previous_release "$current_name"
  fi
  state_set current_release "$release_id"
  atomic_symlink "releases/$release_id" "$HEROINE_CURRENT_LINK" || die "failed to update current symlink"

  if ! is_dry_run; then
    local resolved
    resolved="$(readlink -f "$HEROINE_CURRENT_LINK" 2>/dev/null || true)"
    [[ "$resolved" == "$target" ]] || die "current symlink verification failed (resolved '$resolved', expected '$target')"
  fi

  info "release $release_id is now current"
  return 0
}

if [[ "${BASH_SOURCE[0]:-}" == "${0:-}" ]]; then
  main "$@"
fi
