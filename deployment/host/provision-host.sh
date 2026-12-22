#!/usr/bin/env bash
# HEROINE-EV Phase 50.3 host preparation (one-time, owner-approved).
#
# This script was authored and reviewed during Phase 50.3 but is NOT executed
# by the pipeline and MUST NOT be run without separate explicit owner approval.
#
# It prepares the shared Hostinger VPS for least-privilege GitHub Actions
# deployments by:
#   1. creating the dedicated `heroine-deploy` account (key-only, no general sudo)
#   2. narrowing directory ownership/permissions under /opt/heroine-ev
#   3. introducing the `/opt/heroine-ev/current` release symlink
#   4. installing systemd units for the backend and frontend (replacing the
#      root-owned PM2 `heroine_ev` process)
#   5. installing a narrow sudoers drop-in for the two HEROINE-EV units only
#   6. creating a read-only PostgreSQL backup role and its 0600 credential file
#   7. optionally hardening sshd (PasswordAuthentication no,
#      PermitRootLogin prohibit-password)
#
# It is idempotent and NEVER touches:
#   OHO TECH, MECT, other databases, Nginx site configs, Certbot, DNS, UFW.
#
# Usage:
#   provision-host.sh --deploy-pubkey <path-to-deploy-key.pub> [--apply --yes] [--harden-sshd]
# Default mode is DRY-RUN: prints every action without changing the host.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
# shellcheck source=../../deployment/config/deploy.env
. "${REPO_ROOT}/deployment/config/deploy.env"

APPLY=0
ASSUME_YES=0
HARDEN_SSHD=0
DEPLOY_PUBKEY=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --deploy-pubkey) DEPLOY_PUBKEY="$2"; shift 2 ;;
    --apply) APPLY=1; shift ;;
    --yes) ASSUME_YES=1; shift ;;
    --harden-sshd) HARDEN_SSHD=1; shift ;;
    --help|-h) sed -n '2,28p' "$0"; exit 0 ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done

log()  { printf '%s [%s] %s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" "$1" "${*:2}" >&2; }
die()  { log ERROR "$@"; exit 1; }

run() {
  if [[ "$APPLY" != "1" ]]; then
    log DRY "$*"
    return 0
  fi
  log RUN "$*"
  "$@"
}

# --- Preconditions ----------------------------------------------------------

[[ "$(id -u)" -eq 0 ]] || die "provision-host.sh must be run as root on the VPS"
[[ -n "$DEPLOY_PUBKEY" && -f "$DEPLOY_PUBKEY" ]] || die "--deploy-pubkey <file.pub> is required"
grep -qE '^(ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp(256|384|521)) ' "$DEPLOY_PUBKEY" \
  || die "--deploy-pubkey does not look like an OpenSSH public key"

if [[ "$APPLY" == "1" && "$ASSUME_YES" != "1" ]]; then
  printf 'This will modify the production host. Type "APPLY HEROINE-EV PHASE 50.3" to continue: '
  read -r confirmation
  [[ "$confirmation" == "APPLY HEROINE-EV PHASE 50.3" ]] || die "aborted by operator"
fi

if [[ "$APPLY" != "1" ]]; then
  log INFO "DRY-RUN mode: no host changes will be made (pass --apply --yes to execute)"
fi

for cmd in getent useradd groupadd usermod install visudo systemctl sudo psql pg_isready curl sshd; do
  command -v "$cmd" >/dev/null 2>&1 || die "required command missing: $cmd"
done

# --- 1. deploy account ------------------------------------------------------

ensure_deploy_user() {
  if getent passwd "$HEROINE_DEPLOY_USER" >/dev/null 2>&1; then
    log INFO "deploy user already exists: $HEROINE_DEPLOY_USER"
  else
    run useradd --create-home --home-dir "/home/${HEROINE_DEPLOY_USER}" --shell /bin/bash --comment "HEROINE-EV GitHub Actions deploy" "$HEROINE_DEPLOY_USER"
  fi
  run usermod -aG "$HEROINE_APP_GROUP" "$HEROINE_DEPLOY_USER"
}

install_authorized_keys() {
  local home="/home/${HEROINE_DEPLOY_USER}" auth="${home}/.ssh/authorized_keys"
  local key_line
  key_line="restrict $(tr -d '\r\n' < "$DEPLOY_PUBKEY")"
  run install -d -m 0700 -o "$HEROINE_DEPLOY_USER" -g "$HEROINE_DEPLOY_USER" "${home}/.ssh"
  if [[ -f "$auth" ]] && grep -qF "$(tr -d '\r\n' < "$DEPLOY_PUBKEY")" "$auth"; then
    log INFO "deploy public key already authorized"
    return 0
  fi
  if [[ "$APPLY" == "1" ]]; then
    printf '%s\n' "$key_line" >> "$auth"
    chown "${HEROINE_DEPLOY_USER}:${HEROINE_DEPLOY_USER}" "$auth"
    chmod 0600 "$auth"
    log INFO "authorized deploy key installed at $auth (option: restrict)"
  else
    log DRY "append restrict <deploy-pubkey> to $auth"
  fi
}

# --- 2. directories ---------------------------------------------------------

prepare_directories() {
  run mkdir -p "$HEROINE_APP_ROOT" "$HEROINE_RELEASES_DIR" "$HEROINE_BACKUPS_DIR" "$HEROINE_DEPLOY_DIR" "$HEROINE_DEPLOY_DIR/scripts" "$HEROINE_DEPLOY_DIR/state" "$HEROINE_DEPLOY_DIR/logs" "$HEROINE_DEPLOY_DIR/incoming"

  # Sticky group-writable roots: the deploy account can add its own entries but
  # cannot rename or delete root-owned entries (shared/, legacy releases).
  run chown "root:${HEROINE_DEPLOY_USER}" "$HEROINE_APP_ROOT"
  run chmod 3775 "$HEROINE_APP_ROOT"
  run chown "root:${HEROINE_DEPLOY_USER}" "$HEROINE_RELEASES_DIR"
  run chmod 3775 "$HEROINE_RELEASES_DIR"

  # Backups: deploy can create its own dumps; root-owned baselines are protected by the sticky bit.
  run chown "root:${HEROINE_DEPLOY_USER}" "$HEROINE_BACKUPS_DIR"
  run chmod 1770 "$HEROINE_BACKUPS_DIR"

  # Deploy workspace is owned by the deploy account.
  run chown -R "${HEROINE_DEPLOY_USER}:${HEROINE_DEPLOY_USER}" "$HEROINE_DEPLOY_DIR"
  run chmod 0700 "$HEROINE_DEPLOY_DIR"

  # Shared env: deploy can traverse/stat but not read the 0600 env files.
  run chown "root:${HEROINE_DEPLOY_USER}" "$HEROINE_APP_ROOT/shared"
  run chmod 0710 "$HEROINE_APP_ROOT/shared"

  # Staged releases are created by the deploy account and read by the app user;
  # the app group needs group-read/traverse on the releases root.
  run chgrp "$HEROINE_APP_GROUP" "$HEROINE_RELEASES_DIR"
}

# --- 3. current symlink -----------------------------------------------------

prepare_current_symlink() {
  if [[ -L "${HEROINE_APP_ROOT}/current" ]]; then
    log INFO "current symlink already exists -> $(readlink -f "${HEROINE_APP_ROOT}/current")"
  else
    local seed=""
    if [[ -d "${HEROINE_RELEASES_DIR}/v1.0.0-rc1-a487139" ]]; then
      seed="releases/v1.0.0-rc1-a487139"
    else
      die "no baseline release v1.0.0-rc1-a487139 found in ${HEROINE_RELEASES_DIR}; cannot seed current symlink"
    fi
    run ln -sfn "$seed" "${HEROINE_APP_ROOT}/current"
    run chown -h "${HEROINE_DEPLOY_USER}:${HEROINE_APP_GROUP}" "${HEROINE_APP_ROOT}/current"
    log INFO "seeded current -> $seed (existing rc1 release; no behavior change)"
  fi

  # Keep legacy /opt/heroine-ev/frontend path working and pointing at current/.
  run ln -sfn "current/frontend" "${HEROINE_APP_ROOT}/frontend"
}

# --- 4. systemd units -------------------------------------------------------

install_units() {
  if [[ "$APPLY" == "1" ]]; then
    # Never switch the running units to an incomplete seed release.
    [[ -f "${HEROINE_APP_ROOT}/current/backend/app.jar" ]] \
      || die "seeded current release is missing backend/app.jar; refusing to switch backend unit"
    [[ -d "${HEROINE_APP_ROOT}/current/frontend/.next" ]] \
      || die "seeded current release is missing frontend/.next; refusing to switch frontend unit"
  fi
  run install -m 0644 -o root -g root "${SCRIPT_DIR}/heroine-ev-backend.service" /etc/systemd/system/heroine-ev-backend.service
  run install -m 0644 -o root -g root "${SCRIPT_DIR}/heroine-ev-frontend.service" /etc/systemd/system/heroine-ev-frontend.service
  run systemctl daemon-reload
  run systemctl enable heroine-ev-frontend.service
}

# --- 5. sudoers -------------------------------------------------------------

install_sudoers() {
  if [[ "$APPLY" != "1" ]]; then
    log DRY "install ${SCRIPT_DIR}/heroine-deploy.sudoers to /etc/sudoers.d/heroine-deploy (0440 root:root) after visudo validation"
    return 0
  fi
  local tmp="/etc/sudoers.d/.heroine-deploy.tmp.$$"
  install -m 0440 -o root -g root "${SCRIPT_DIR}/heroine-deploy.sudoers" "$tmp" || die "unable to stage sudoers drop-in"
  if ! visudo -cqf "$tmp"; then
    rm -f "$tmp"
    die "sudoers drop-in failed visudo validation"
  fi
  mv -f "$tmp" /etc/sudoers.d/heroine-deploy
  log INFO "installed /etc/sudoers.d/heroine-deploy (validated with visudo)"
}

# --- 6. database backup role ------------------------------------------------

create_backup_role() {
  local password=""
  local env_file="${HEROINE_DEPLOY_DIR}/db-backup.env"

  if [[ -f "$env_file" ]]; then
    log INFO "backup credentials file already exists; leaving it unchanged: $env_file"
    return 0
  fi

  if [[ "$APPLY" != "1" ]]; then
    log DRY "create PostgreSQL role ${DB_BACKUP_USER} (LOGIN, pg_read_all_data, CONNECT on ${DB_NAME})"
    log DRY "write ${env_file} (0600 ${HEROINE_DEPLOY_USER}) with DB_BACKUP_USER and generated PGPASSWORD"
    return 0
  fi

  password="$(openssl rand -hex 24 2>/dev/null || head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  [[ -n "$password" ]] || die "failed to generate backup role password"

  sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -v db_name="$DB_NAME" \
    -f - < "${SCRIPT_DIR}/backup-role.sql" || die "failed to create/grant backup role"

  # Set the generated password from stdin so it never appears in process argv.
  printf "ALTER ROLE %s WITH LOGIN PASSWORD '%s';\n" "$DB_BACKUP_USER" "$password" \
    | sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 || die "failed to set backup role password"

  umask 077
  {
    printf 'DB_BACKUP_USER=%s\n' "$DB_BACKUP_USER"
    printf 'PGPASSWORD=%s\n' "$password"
  } > "$env_file" || die "failed to write $env_file"
  chown "${HEROINE_DEPLOY_USER}:${HEROINE_DEPLOY_USER}" "$env_file"
  chmod 0600 "$env_file"

  if ! PGPASSWORD="$password" psql -X -q -h "$DB_HOST" -p "$DB_PORT" -U "$DB_BACKUP_USER" -d "$DB_NAME" -tAc 'select 1' >/dev/null 2>&1; then
    die "backup role verification failed: unable to connect to ${DB_NAME} as ${DB_BACKUP_USER}"
  fi
  log INFO "backup role ${DB_BACKUP_USER} verified; credentials written to ${env_file} (0600)"
}

# --- 7. migrate frontend from root PM2 to systemd ---------------------------

migrate_frontend_to_systemd() {
  if ! command -v pm2 >/dev/null 2>&1; then
    log INFO "pm2 not found; nothing to migrate"
  else
    if pm2 jlist 2>/dev/null | grep -q '"name":"heroine_ev"'; then
      run pm2 delete heroine_ev
      run pm2 save
    else
      log INFO "PM2 process heroine_ev not present; already migrated"
    fi
  fi
  run systemctl restart heroine-ev-backend.service
  run systemctl enable --now heroine-ev-frontend.service
}

# --- 8. optional sshd hardening ---------------------------------------------

harden_sshd() {
  if [[ "$HARDEN_SSHD" != "1" ]]; then
    log INFO "sshd hardening skipped (pass --harden-sshd after confirming all tenants use key auth)"
    return 0
  fi
  local dropin="/etc/ssh/sshd_config.d/60-heroine-ev-hardening.conf"
  if [[ "$APPLY" != "1" ]]; then
    log DRY "write $dropin (PasswordAuthentication no; PermitRootLogin prohibit-password), validate with sshd -t, reload ssh"
    return 0
  fi
  install -d -m 0755 /etc/ssh/sshd_config.d
  cat > "$dropin" <<'EOF'
# Installed for HEROINE-EV Phase 50.3 (owner-approved sshd hardening)
PasswordAuthentication no
PermitRootLogin prohibit-password
EOF
  chmod 0644 "$dropin"
  if ! sshd -t; then
    rm -f "$dropin"
    die "sshd configuration test failed; drop-in removed"
  fi
  systemctl reload ssh || die "sshd reload failed"
  log INFO "sshd hardened and reloaded (${dropin})"
}

# --- 9. verification --------------------------------------------------------

verify_host() {
  if [[ "$APPLY" != "1" ]]; then
    log DRY "verify units, permissions, backup role, and HEROINE-EV health endpoints"
    return 0
  fi
  local failed=0

  systemctl is-active --quiet heroine-ev-backend.service || { log ERROR "backend unit is not active"; failed=1; }
  systemctl is-active --quiet heroine-ev-frontend.service || { log ERROR "frontend unit is not active"; failed=1; }

  [[ "$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 http://127.0.0.1:${FRONTEND_PORT}/ || true)" == "200" ]] \
    || { log ERROR "frontend on 127.0.0.1:${FRONTEND_PORT} is not healthy"; failed=1; }
  [[ "$(curl -s --max-time 5 http://127.0.0.1:${BACKEND_PORT}/actuator/health || true)" == *'"status":"UP"'* ]] \
    || { log ERROR "backend on 127.0.0.1:${BACKEND_PORT} is not healthy"; failed=1; }

  visudo -cq || { log ERROR "visudo validation failed"; failed=1; }
  sudo -n -l -U "$HEROINE_DEPLOY_USER" 2>/dev/null | grep -q "$BACKEND_SERVICE" \
    || { log ERROR "sudoers rule for $HEROINE_DEPLOY_USER not detected"; failed=1; }

  # Run the same read-only preflight as the deploy account (never as root).
  # Stage a temporary deploy-readable copy so the provisioning checkout itself
  # can stay root-only.
  local verify_dir verify_rc=0
  verify_dir="$(mktemp -d /tmp/heroine-preflight.XXXXXX)" || die "unable to create preflight staging directory"
  mkdir -p "${verify_dir}/scripts/lib" "${verify_dir}/config"
  install -m 0755 -o root -g root "${SCRIPT_DIR}/../scripts/preflight.sh" "${verify_dir}/scripts/preflight.sh"
  install -m 0644 -o root -g root "${SCRIPT_DIR}/../scripts/lib/common.sh" "${verify_dir}/scripts/lib/common.sh"
  install -m 0644 -o root -g root "${REPO_ROOT}/deployment/config/deploy.env" "${verify_dir}/config/deploy.env"
  chmod 0755 "${verify_dir}" "${verify_dir}/scripts" "${verify_dir}/scripts/lib" "${verify_dir}/config"
  sudo -u "$HEROINE_DEPLOY_USER" env \
    HEROINE_CONFIG_FILE="${verify_dir}/config/deploy.env" \
    bash "${verify_dir}/scripts/preflight.sh" --dry-run || verify_rc=1
  rm -rf -- "$verify_dir"
  if (( verify_rc != 0 )); then
    log ERROR "preflight.sh failed after provisioning"
    failed=1
  fi

  if (( failed > 0 )); then
    die "host verification failed; inspect the messages above"
  fi
  log INFO "host provisioning verified"
}

# --- main -------------------------------------------------------------------

log INFO "HEROINE-EV Phase 50.3 host preparation (mode=$([[ "$APPLY" == "1" ]] && echo APPLY || echo DRY-RUN))"
ensure_deploy_user
install_authorized_keys
prepare_directories
prepare_current_symlink
install_units
install_sudoers
create_backup_role
migrate_frontend_to_systemd
harden_sshd
verify_host
log INFO "done"
