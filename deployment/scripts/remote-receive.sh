#!/usr/bin/env bash
# HEROINE-EV release receiver (runs on the VPS as the deploy account).
#
# Self-contained bootstrap uploaded alongside a release bundle. Verifies the
# bundle checksum and internal SHA256SUMS, stages the release atomically into
# /opt/heroine-ev/releases/<release-id>, and installs the release's own deploy
# scripts into /opt/heroine-ev/deploy/scripts/<release-id>.
#
# Guarantees:
#   - Never overwrites an existing release directory.
#   - Never modifies the active release or the current symlink.
#   - Never touches the database, Nginx, or services.
#
# Usage (run as the least-privilege deploy account on the VPS, uploaded with
# the release bundle):
#   remote-receive.sh --release-id <id> --sha <40hex> --bundle <path> \
#     --bundle-sha256 <64hex> --app-root <dir> --releases-dir <dir> \
#     --deploy-dir <dir> --app-group <group>

set -uo pipefail

log()  { printf '%s [%s] %s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" "$1" "${*:2}" >&2; }
info() { log INFO "$@"; }
warn() { log WARN "$@"; }
die()  { log ERROR "$@"; exit 1; }

RELEASE_ID=""
RELEASE_SHA=""
BUNDLE=""
BUNDLE_SHA256=""
APP_ROOT=""
RELEASES_DIR=""
DEPLOY_DIR=""
APP_GROUP=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --release-id) RELEASE_ID="$2"; shift 2 ;;
    --sha) RELEASE_SHA="$2"; shift 2 ;;
    --bundle) BUNDLE="$2"; shift 2 ;;
    --bundle-sha256) BUNDLE_SHA256="$2"; shift 2 ;;
    --app-root) APP_ROOT="$2"; shift 2 ;;
    --releases-dir) RELEASES_DIR="$2"; shift 2 ;;
    --deploy-dir) DEPLOY_DIR="$2"; shift 2 ;;
    --app-group) APP_GROUP="$2"; shift 2 ;;
    *) die "unknown argument: $1" ;;
  esac
done

[[ "$RELEASE_ID" =~ ^[0-9]{8}T[0-9]{6}Z-[0-9a-f]{12}$ ]] || die "invalid release id: '$RELEASE_ID'"
[[ "$RELEASE_SHA" =~ ^[0-9a-f]{40}$ ]] || die "invalid release sha"
[[ "$BUNDLE_SHA256" =~ ^[0-9a-f]{64}$ ]] || die "invalid bundle sha256"
[[ -n "$APP_ROOT" && -n "$RELEASES_DIR" && -n "$DEPLOY_DIR" && -n "$APP_GROUP" ]] || die "missing required path arguments"
[[ -f "$BUNDLE" ]] || die "bundle not found: $BUNDLE"
[[ -d "$RELEASES_DIR" ]] || die "releases directory missing: $RELEASES_DIR"
[[ ! -e "${RELEASES_DIR}/${RELEASE_ID}" ]] || die "release directory already exists: ${RELEASES_DIR}/${RELEASE_ID} (refusing to overwrite)"

for cmd in sha256sum tar node chgrp chmod; do
  command -v "$cmd" >/dev/null 2>&1 || die "required command missing: $cmd"
done

incoming_root="$(dirname "$BUNDLE")"
extract_dir="${incoming_root}/extract"

info "verifying bundle checksum"
actual_sha="$(sha256sum "$BUNDLE" | awk '{print $1}')"
[[ "$actual_sha" == "$BUNDLE_SHA256" ]] || die "bundle checksum mismatch (got $actual_sha, expected $BUNDLE_SHA256)"

info "extracting bundle"
rm -rf -- "$extract_dir"
mkdir -p "$extract_dir" || die "unable to create extract directory"
tar -xzf "$BUNDLE" -C "$extract_dir" || die "unable to extract bundle"

for required in SHA256SUMS release.json frontend.tar.gz backend/app.jar scripts/deploy.sh; do
  [[ -e "${extract_dir}/${required}" ]] || die "bundle member missing: ${required}"
done

info "verifying internal SHA256SUMS"
(cd "$extract_dir" && sha256sum -c --strict SHA256SUMS >/dev/null 2>&1) || die "internal SHA256SUMS verification failed"

read_release_field() {
  node -e '
    const fs = require("node:fs");
    try {
      const doc = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
      const value = doc[process.argv[2]];
      process.stdout.write(value === undefined || value === null ? "" : String(value));
    } catch {
      process.stdout.write("");
    }
  ' "$1" "$2"
}
meta_release_id="$(read_release_field "$extract_dir/release.json" release_id)"
meta_sha="$(read_release_field "$extract_dir/release.json" sha)"
[[ "$meta_release_id" == "$RELEASE_ID" ]] || die "release.json release_id '$meta_release_id' does not match '$RELEASE_ID'"
[[ "$meta_sha" == "$RELEASE_SHA" ]] || die "release.json sha '$meta_sha' does not match '$RELEASE_SHA'"

staging_dir="${RELEASES_DIR}/.staging-${RELEASE_ID}-$$"
rm -rf -- "$staging_dir"
mkdir -p "${staging_dir}/frontend" "${staging_dir}/backend" || die "unable to create staging directory"

cleanup_staging() {
  [[ -d "$staging_dir" ]] && rm -rf -- "$staging_dir" 2>/dev/null || true
}
trap cleanup_staging EXIT

info "staging backend jar"
cp "${extract_dir}/backend/app.jar" "${staging_dir}/backend/app.jar" || die "unable to stage backend jar"
cp "${extract_dir}/release.json" "${staging_dir}/release.json" || die "unable to stage release.json"

info "staging frontend build"
tar -xzf "${extract_dir}/frontend.tar.gz" -C "${staging_dir}/frontend" || die "unable to extract frontend build"

# The Next.js server runs as the app user (group APP_GROUP) and writes only to
# .next/cache; everything else is read-only for the app user.
chgrp -R "$APP_GROUP" "$staging_dir" || die "unable to set group $APP_GROUP on staged release"
chmod -R g+rX,o-rwx "$staging_dir" || die "unable to set release permissions"
mkdir -p "${staging_dir}/frontend/.next/cache" || die "unable to create .next/cache"
chgrp -R "$APP_GROUP" "${staging_dir}/frontend/.next/cache"
chmod 2775 "${staging_dir}/frontend/.next/cache"

info "publishing release ${RELEASE_ID} (atomic rename)"
mv "${staging_dir}" "${RELEASES_DIR}/${RELEASE_ID}" || die "unable to publish release directory"
trap - EXIT

# Install the release's scripts and config so deploy.sh can run from a stable
# per-release path. Never overwrites an existing active release.
scripts_dest="${DEPLOY_DIR}/scripts/${RELEASE_ID}"
stats_dir="${DEPLOY_DIR}/state"
mkdir -p "$(dirname "$scripts_dest")" "$stats_dir" || die "unable to prepare deploy directories"
rm -rf -- "$scripts_dest"
cp -R "${extract_dir}/scripts" "$scripts_dest" || die "unable to install deploy scripts"
chmod +x "${scripts_dest}"/*.sh 2>/dev/null || true

rm -rf -- "$extract_dir" 2>/dev/null || true

info "release ${RELEASE_ID} staged at ${RELEASES_DIR}/${RELEASE_ID}"
printf '%s\n' "${RELEASES_DIR}/${RELEASE_ID}"
exit 0
