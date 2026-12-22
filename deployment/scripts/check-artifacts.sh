#!/usr/bin/env bash
# HEROINE-EV release artifact verification.
#
# Verifies that a staged release directory (or CI artifact directory) contains
# a complete frontend build, a Java 21 Spring Boot jar, and a release.json that
# matches the built artifacts and the expected production build environment.
#
# Read-only. Safe to run on CI runners, production hosts, and local sandboxes.
#
# Usage: check-artifacts.sh --dir <release-dir> [--expected-release-id <id>] [--expected-sha <40hex>]

if [[ -n "${BASH_SOURCE[0]:-}" ]]; then
  HEROINE_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  # shellcheck source=lib/common.sh
  . "$HEROINE_SCRIPT_DIR/lib/common.sh"
fi

load_config

FAILURES=0
fail() { error "$*"; FAILURES=$((FAILURES + 1)); }
ok()   { info "ok    $*"; }

inspect_jar() {
  local helper="${HEROINE_SCRIPT_DIR}/lib/jar.mjs"
  [[ -f "$helper" ]] || { error "jar helper not found: $helper"; return 1; }
  node "$helper" info "$1"
}

main() {
  local dir="" expected_release_id="" expected_sha=""

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --dir) dir="$2"; shift 2 ;;
      --expected-release-id) expected_release_id="$2"; shift 2 ;;
      --expected-sha) expected_sha="$2"; shift 2 ;;
      --help|-h) sed -n '2,12p' "$0" 2>/dev/null; return 0 ;;
      *) die "unknown argument: $1" ;;
    esac
  done

  [[ -n "$dir" ]] || die "--dir is required"
  require_dir "$dir"

  local release_json="$dir/release.json"
  local frontend_dir="$dir/frontend"
  local jar="$dir/backend/app.jar"
  local jar_real

  require_file "$release_json"

  # --- release.json --------------------------------------------------------
  local schema rel_id sha short_sha source_ref built_at next_version frontend_build_id jar_sha256
  schema="$(json_get "$release_json" schema)"
  rel_id="$(json_get "$release_json" release_id)"
  sha="$(json_get "$release_json" sha)"
  short_sha="$(json_get "$release_json" short_sha)"
  source_ref="$(json_get "$release_json" source_ref)"
  built_at="$(json_get "$release_json" built_at)"
  next_version="$(json_get "$release_json" next_version)"
  frontend_build_id="$(json_get "$release_json" frontend_build_id)"
  jar_sha256="$(json_get "$release_json" backend_jar_sha256)"

  [[ "$schema" == "1" ]] || fail "release.json schema must be 1 (got '${schema:-missing}')"
  validate_release_id "$rel_id" || fail "release.json release_id is invalid: '${rel_id:-missing}'"
  validate_sha "$sha" || fail "release.json sha is not a 40-char commit SHA"
  [[ "$short_sha" == "${sha:0:12}" ]] || fail "release.json short_sha does not match sha"
  [[ "$source_ref" == "refs/heads/main" ]] || fail "release must be built from refs/heads/main (got '${source_ref:-missing}')"
  [[ -n "$built_at" ]] || fail "release.json built_at missing"
  [[ -n "$next_version" ]] || fail "release.json next_version missing"
  [[ -n "$frontend_build_id" ]] || fail "release.json frontend_build_id missing"
  validate_sha256 "$jar_sha256" || fail "release.json backend_jar_sha256 is not a sha256"

  if [[ -n "$expected_release_id" && "$rel_id" != "$expected_release_id" ]]; then
    fail "release_id mismatch: release.json has '$rel_id', expected '$expected_release_id'"
  fi
  if [[ -n "$expected_sha" && "$sha" != "$expected_sha" ]]; then
    fail "sha mismatch: release.json has '$sha', expected '$expected_sha'"
  fi

  local site_url api_url proto_mode
  site_url="$(json_get "$release_json" build_env.NEXT_PUBLIC_SITE_URL)"
  api_url="$(json_get "$release_json" build_env.NEXT_PUBLIC_API_BASE_URL)"
  proto_mode="$(json_get "$release_json" build_env.NEXT_PUBLIC_PROTOTYPE_MODE)"
  [[ "$site_url" == "$EXPECTED_SITE_URL" ]] || fail "build_env.NEXT_PUBLIC_SITE_URL='$site_url' does not match expected '$EXPECTED_SITE_URL'"
  [[ "$api_url" == "$EXPECTED_API_BASE_URL" ]] || fail "build_env.NEXT_PUBLIC_API_BASE_URL='$api_url' does not match expected '$EXPECTED_API_BASE_URL'"
  [[ "$proto_mode" == "$EXPECTED_PROTOTYPE_MODE" ]] || fail "build_env.NEXT_PUBLIC_PROTOTYPE_MODE='$proto_mode' does not match expected '$EXPECTED_PROTOTYPE_MODE'"

  [[ "$FAILURES" -eq 0 ]] && ok "release.json metadata (release_id=$rel_id sha=${sha:0:12} ref=$source_ref)"

  # --- frontend ------------------------------------------------------------
  require_dir "$frontend_dir"

  if [[ -s "$frontend_dir/.next/BUILD_ID" ]]; then
    local actual_build_id
    actual_build_id="$(tr -d '\r\n' < "$frontend_dir/.next/BUILD_ID")"
    if [[ "$actual_build_id" == "$frontend_build_id" ]]; then
      ok "frontend .next/BUILD_ID matches release.json"
    else
      fail "frontend .next/BUILD_ID '$actual_build_id' does not match release.json '$frontend_build_id'"
    fi
  else
    fail "frontend build missing: $frontend_dir/.next/BUILD_ID"
  fi

  local installed_next
  if [[ -f "$frontend_dir/node_modules/next/package.json" ]]; then
    installed_next="$(json_get "$frontend_dir/node_modules/next/package.json" version)"
    if [[ "$installed_next" == "$next_version" ]]; then
      ok "frontend node_modules/next version $installed_next matches release.json"
    else
      fail "frontend node_modules/next version '$installed_next' does not match release.json '$next_version'"
    fi
  else
    fail "frontend node_modules/next is missing"
  fi

  if compgen -G "$frontend_dir/node_modules/@next/swc-linux-x64-*" >/dev/null; then
    ok "frontend ships a Linux x64 Next.js SWC binary"
  else
    fail "frontend node_modules has no Linux x64 Next.js SWC binary (@next/swc-linux-x64-*)"
  fi

  if [[ -f "$frontend_dir/next.config.ts" && -f "$frontend_dir/src/lib/security/security-headers.ts" ]]; then
    ok "frontend next.config.ts and its security-headers import are present"
  else
    fail "frontend runtime configuration files missing (next.config.ts / src/lib/security/security-headers.ts)"
  fi

  if [[ -f "$frontend_dir/package.json" ]]; then
    ok "frontend package.json present"
  else
    fail "frontend package.json missing"
  fi

  # --- backend -------------------------------------------------------------
  if [[ ! -f "$jar" ]]; then
    fail "backend artifact missing: $jar"
  else
    local jar_bytes jar_min_bytes="${JAR_MIN_BYTES:-20000000}"
    jar_bytes="$(file_size "$jar" 2>/dev/null || echo 0)"
    if (( jar_bytes >= jar_min_bytes )); then
      ok "backend jar size ${jar_bytes} bytes (minimum ${jar_min_bytes})"
    else
      fail "backend jar is unexpectedly small (${jar_bytes} bytes, minimum ${jar_min_bytes})"
    fi

    local actual_jar_sha
    actual_jar_sha="$(file_sha256 "$jar")"
    if [[ "$actual_jar_sha" == "$jar_sha256" ]]; then
      ok "backend jar sha256 matches release.json"
    else
      fail "backend jar sha256 '$actual_jar_sha' does not match release.json '$jar_sha256'"
    fi

    jar_real="$(readlink -f "$jar" 2>/dev/null || echo "$jar")"
    local jar_helper="${HEROINE_SCRIPT_DIR}/lib/jar.mjs"
    if [[ ! -f "$jar_helper" ]] || ! node "$jar_helper" verify "$jar_real" >/dev/null 2>&1; then
      fail "backend jar is not a readable zip archive"
    else
      local inspection java_major sb_version has_prod migration_count
      inspection="$(inspect_jar "$jar_real" 2>&1)" || { fail "unable to inspect backend jar: $inspection"; inspection=""; }

      if [[ -n "$inspection" ]]; then
        java_major="$(sed -n 's/^java_major=//p' <<<"$inspection")"
        sb_version="$(sed -n 's/^spring_boot_version=//p' <<<"$inspection")"
        has_prod="$(sed -n 's/^has_prod_config=//p' <<<"$inspection")"
        migration_count="$(sed -n 's/^migration_count=//p' <<<"$inspection")"

        if [[ "$java_major" == "$JAVA_MAJOR_REQUIRED" ]]; then
          ok "backend bytecode targets Java $java_major"
        else
          fail "backend bytecode targets Java '${java_major:-unknown}', expected $JAVA_MAJOR_REQUIRED"
        fi

        if [[ "$sb_version" == 3.4.* ]]; then
          ok "backend Spring Boot $sb_version"
        else
          fail "unexpected Spring Boot version '${sb_version:-unknown}'"
        fi

        if [[ "$has_prod" == "true" ]]; then
          ok "backend jar contains application-prod.yml"
        else
          fail "backend jar is missing application-prod.yml"
        fi

        if [[ "$migration_count" =~ ^[0-9]+$ ]] && (( migration_count > 0 )); then
          ok "backend jar contains $migration_count Flyway migration(s)"
        else
          fail "backend jar contains no Flyway migrations"
        fi
      fi
    fi
  fi

  if (( FAILURES > 0 )); then
    die "artifact verification failed with $FAILURES error(s)"
  fi

  info "artifact verification passed for $dir"
  return 0
}

if [[ "${BASH_SOURCE[0]:-}" == "${0:-}" ]]; then
  main "$@"
fi
