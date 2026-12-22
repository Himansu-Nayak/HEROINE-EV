#!/usr/bin/env bash
# HEROINE-EV release retention.
#
# Keeps the active release, the recorded previous release, the last good
# release, plus the newest RELEASE_RETENTION managed releases. Only directories
# whose names match the managed release-id format are ever considered for
# deletion; legacy release directories (v1.0.0-rc1-a487139, phase48-18b14a0)
# are never touched.
#
# Usage: prune-releases.sh [--dry-run]

if [[ -n "${BASH_SOURCE[0]:-}" ]]; then
  HEROINE_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  # shellcheck source=lib/common.sh
  . "$HEROINE_SCRIPT_DIR/lib/common.sh"
fi

load_config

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

  require_var HEROINE_RELEASES_DIR RELEASE_RETENTION
  require_dir "$HEROINE_RELEASES_DIR"

  local keep="${RELEASE_RETENTION:-5}"
  [[ "$keep" =~ ^[0-9]+$ ]] && (( keep >= 2 )) || die "RELEASE_RETENTION must be an integer >= 2 (got '$keep')"

  local protected=()
  local current_target current_name
  current_target="$(readlink -f "$HEROINE_CURRENT_LINK" 2>/dev/null || true)"
  current_name="$(basename "${current_target:-}")"
  [[ -n "$current_name" ]] && protected+=("$current_name")
  [[ -n "$(state_get previous_release)" ]] && protected+=("$(state_get previous_release)")
  [[ -n "$(state_get last_good_release)" ]] && protected+=("$(state_get last_good_release)")
  [[ -n "$(state_get rollback_from)" ]] && protected+=("$(state_get rollback_from)")

  local -a managed=()
  local entry name
  while IFS= read -r entry; do
    [[ -n "$entry" ]] || continue
    name="$(basename "$entry")"
    validate_release_id "$name" || continue
    managed+=("$name")
  done < <(find "$HEROINE_RELEASES_DIR" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' 2>/dev/null | sort -rn | awk '{sub(/^[^ ]+ /, ""); print}')

  local count=0 deleted=0 skipped=0 keep_name p is_protected
  for name in "${managed[@]}"; do
    count=$((count + 1))
    if (( count <= keep )); then
      info "retention: keep $name (position $count/$keep)"
      continue
    fi

    is_protected=0
    for p in "${protected[@]}"; do
      [[ "$p" == "$name" ]] && is_protected=1
    done

    if (( is_protected == 1 )); then
      info "retention: keep $name (referenced by deploy state)"
      skipped=$((skipped + 1))
      continue
    fi

    info "retention: remove $name"
    run_rw rm -rf -- "${HEROINE_RELEASES_DIR:?}/${name}"
    deleted=$((deleted + 1))
  done

  info "retention summary: managed=${#managed[@]} kept_newest=$keep removed=$deleted protected_extra=$skipped"
  return 0
}

if [[ "${BASH_SOURCE[0]:-}" == "${0:-}" ]]; then
  main "$@"
fi
