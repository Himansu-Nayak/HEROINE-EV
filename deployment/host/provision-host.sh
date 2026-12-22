#!/usr/bin/env bash
# HEROINE-EV Phase 50.3+ host preparation (one-time, owner-approved).
#
# This script was authored and reviewed for safe, idempotent host preparation
# and MUST NOT be executed without explicit owner approval.
#
# It prepares the shared Hostinger VPS for least-privilege GitHub Actions
# deployments by:
#   1. validating/creating the app group/user and dedicated `heroine-deploy` account
#   2. creating /opt/heroine-ev/{releases,backups,deploy,shared,logs} safely
#   3. bootstrapping or validating `/opt/heroine-ev/current` without hardcoding a single rc1 tag
#   4. installing and enabling both systemd units (backend + frontend)
#   5. installing a narrow sudoers drop-in for the two HEROINE-EV units only
#   6. creating a read-only PostgreSQL backup role and its 0600 credential file
#   7. safely migrating an existing PM2 `heroine_ev` frontend only after the
#      new systemd service is verified healthy (with PM2 rollback on failure)
#   8. optionally hardening sshd (PasswordAuthentication no, PermitRootLogin prohibit-password)
#
# Usage:
#   provision-host.sh --deploy-pubkey <path-to-deploy-key.pub> [--seed-release <name>] [--apply --yes] [--harden-sshd]
# Default mode is DRY-RUN: checks prerequisites, classifies installation state, and prints actions without mutating the host.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
# shellcheck source=../../deployment/config/deploy.env
. "${REPO_ROOT}/deployment/config/deploy.env"

APPLY=0
ASSUME_YES=0
HARDEN_SSHD=0
DEPLOY_PUBKEY=""
SEED_RELEASE=""
HOST_STATE="unknown"
RESOLVED_SEED_PATH=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --deploy-pubkey) DEPLOY_PUBKEY="$2"; shift 2 ;;
    --seed-release) SEED_RELEASE="$2"; shift 2 ;;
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

if [[ -n "$SEED_RELEASE" ]]; then
  [[ "$SEED_RELEASE" =~ ^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$ && "$SEED_RELEASE" != *".."* ]] \
    || die "invalid --seed-release name: '$SEED_RELEASE'"
fi

if [[ "$APPLY" == "1" && "$ASSUME_YES" != "1" ]]; then
  printf 'This will modify the production host. Type "APPLY HEROINE-EV PHASE 50.3" to continue: '
  read -r confirmation
  [[ "$confirmation" == "APPLY HEROINE-EV PHASE 50.3" ]] || die "aborted by operator"
fi

if [[ "$APPLY" != "1" ]]; then
  log INFO "DRY-RUN mode: no host changes will be made (pass --apply --yes to execute)"
fi

for cmd in getent useradd groupadd usermod install visudo systemctl sudo psql pg_isready curl sshd readlink; do
  command -v "$cmd" >/dev/null 2>&1 || die "required command missing: $cmd"
done

# --- 0. Prerequisite & Installation State Inspection ------------------------

is_valid_release_dir() {
  local dir="$1"
  [[ -d "$dir" && -f "$dir/backend/app.jar" && -d "$dir/frontend/.next" ]]
}

detect_pm2_heroine() {
  command -v pm2 >/dev/null 2>&1 || return 1
  pm2 jlist 2>/dev/null | grep -q '"name":"heroine_ev"'
}

inspect_prerequisites_and_state() {
  local prereq_errors=0
  local has_current=0 has_pm2=0 has_systemd_fe=0 has_systemd_be=0

  log INFO "Inspecting host prerequisites and installation state..."

  if getent group "$HEROINE_APP_GROUP" >/dev/null 2>&1; then
    log INFO "app group present: $HEROINE_APP_GROUP"
  else
    log WARN "app group missing: $HEROINE_APP_GROUP (will be created on --apply)"
  fi

  if getent passwd "$HEROINE_APP_USER" >/dev/null 2>&1; then
    log INFO "app user present: $HEROINE_APP_USER"
  else
    log WARN "app user missing: $HEROINE_APP_USER (will be created on --apply)"
  fi

  if [[ -d "${HEROINE_APP_ROOT}/shared" ]]; then
    log INFO "shared directory present: ${HEROINE_APP_ROOT}/shared"
  else
    log WARN "shared directory missing: ${HEROINE_APP_ROOT}/shared (will be created on --apply)"
  fi

  for env_name in backend.env frontend.env; do
    if [[ -f "${HEROINE_APP_ROOT}/shared/${env_name}" ]]; then
      log INFO "runtime env present: ${HEROINE_APP_ROOT}/shared/${env_name}"
    else
      log WARN "runtime env missing: ${HEROINE_APP_ROOT}/shared/${env_name}"
      [[ "$APPLY" == "1" ]] && { log ERROR "refusing --apply without ${HEROINE_APP_ROOT}/shared/${env_name}"; prereq_errors=1; }
    fi
  done

  if [[ -d "${HEROINE_APP_ROOT}/logs" ]]; then
    log INFO "logs directory present: ${HEROINE_APP_ROOT}/logs"
  else
    log WARN "logs directory missing: ${HEROINE_APP_ROOT}/logs (will be created on --apply)"
  fi

  if pg_isready -h "$DB_HOST" -p "$DB_PORT" >/dev/null 2>&1; then
    log INFO "PostgreSQL reachable at ${DB_HOST}:${DB_PORT}"
  else
    log WARN "PostgreSQL not reachable at ${DB_HOST}:${DB_PORT}"
    prereq_errors=1
  fi

  if [[ -L "${HEROINE_APP_ROOT}/current" ]]; then
    has_current=1
    local current_target
    current_target="$(readlink -f "${HEROINE_APP_ROOT}/current" 2>/dev/null || true)"
    if is_valid_release_dir "$current_target"; then
      log INFO "current symlink valid -> $current_target"
    else
      log ERROR "current symlink points to incomplete/missing release: '${current_target:-broken}'"
      prereq_errors=1
    fi
  elif [[ -e "${HEROINE_APP_ROOT}/current" ]]; then
    log ERROR "${HEROINE_APP_ROOT}/current exists and is not a symlink (ambiguous state)"
    prereq_errors=1
  fi

  if detect_pm2_heroine; then
    has_pm2=1
    log INFO "PM2 process 'heroine_ev' detected (PM2 migration candidate)"
  fi

  if systemctl list-unit-files "$FRONTEND_SERVICE" 2>/dev/null | grep -q "$FRONTEND_SERVICE"; then
    has_systemd_fe=1
  fi
  if systemctl list-unit-files "$BACKEND_SERVICE" 2>/dev/null | grep -q "$BACKEND_SERVICE"; then
    has_systemd_be=1
  fi

  if (( has_pm2 == 1 && has_systemd_fe == 1 )) && systemctl is-active --quiet "$FRONTEND_SERVICE"; then
    log ERROR "ambiguous state: both PM2 'heroine_ev' and active $FRONTEND_SERVICE detected"
    prereq_errors=1
  fi

  if (( has_current == 1 && has_systemd_fe == 1 && has_systemd_be == 1 && has_pm2 == 0 )); then
    HOST_STATE="already-provisioned"
  elif (( has_pm2 == 1 )); then
    HOST_STATE="pm2-migration"
  else
    HOST_STATE="fresh"
  fi
  log INFO "Classified installation state: $HOST_STATE"

  # Resolve seed release when `current` symlink does not yet exist.
  if (( has_current == 0 )); then
    if [[ -n "$SEED_RELEASE" ]]; then
      if is_valid_release_dir "${HEROINE_RELEASES_DIR}/${SEED_RELEASE}"; then
        RESOLVED_SEED_PATH="releases/${SEED_RELEASE}"
      else
        log ERROR "explicit --seed-release '${SEED_RELEASE}' is missing or incomplete under ${HEROINE_RELEASES_DIR}"
        prereq_errors=1
      fi
    elif [[ -d "$HEROINE_RELEASES_DIR" ]]; then
      local candidate
      for candidate in "${HEROINE_RELEASES_DIR}"/*; do
        if [[ -d "$candidate" && ! -L "$candidate" ]] && is_valid_release_dir "$candidate"; then
          RESOLVED_SEED_PATH="releases/$(basename "$candidate")"
          break
        fi
      done
    fi

    if [[ -n "$RESOLVED_SEED_PATH" ]]; then
      log INFO "resolved valid seed release: $RESOLVED_SEED_PATH"
    else
      log WARN "no complete seed release found under ${HEROINE_RELEASES_DIR}"
      if [[ "$HOST_STATE" == "pm2-migration" || "$APPLY" == "1" ]]; then
        log ERROR "refusing to activate an empty/missing release; stage a complete release or pass --seed-release <name>"
        prereq_errors=1
      fi
    fi
  fi

  if (( prereq_errors > 0 )); then
    die "host prerequisite/state check failed; resolve the errors above before --apply"
  fi
}

# --- 1. app & deploy accounts -----------------------------------------------

ensure_app_account() {
  if getent group "$HEROINE_APP_GROUP" >/dev/null 2>&1; then
    log INFO "app group already exists: $HEROINE_APP_GROUP"
  else
    run groupadd --system "$HEROINE_APP_GROUP"
  fi

  if getent passwd "$HEROINE_APP_USER" >/dev/null 2>&1; then
    log INFO "app user already exists: $HEROINE_APP_USER"
  else
    run useradd --system --no-create-home --gid "$HEROINE_APP_GROUP" --shell /usr/sbin/nologin --comment "HEROINE-EV runtime user" "$HEROINE_APP_USER"
  fi
}

ensure_deploy_user() {
  if getent passwd "$HEROINE_DEPLOY_USER" >/dev/null 2>&1; then
    log INFO "deploy user already exists: $HEROINE_DEPLOY_USER"
  else
    run useradd --create-home --home-dir "/home/${HEROINE_DEPLOY_USER}" --shell /bin/bash --comment "HEROINE-EV GitHub Actions deploy" "$HEROINE_DEPLOY_USER"
  fi
  run usermod -aG "$HEROINE_APP_GROUP" "$HEROINE_DEPLOY_USER"
}

install_authorized_keys() {
  local home="/home/${HEROINE_DEPLOY_USER}"
  local auth="${home}/.ssh/authorized_keys"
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
  run mkdir -p \
    "$HEROINE_APP_ROOT" \
    "$HEROINE_RELEASES_DIR" \
    "$HEROINE_BACKUPS_DIR" \
    "$HEROINE_DEPLOY_DIR" \
    "$HEROINE_DEPLOY_DIR/scripts" \
    "$HEROINE_DEPLOY_DIR/state" \
    "$HEROINE_DEPLOY_DIR/logs" \
    "$HEROINE_DEPLOY_DIR/incoming" \
    "${HEROINE_APP_ROOT}/shared" \
    "${HEROINE_APP_ROOT}/logs"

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
  run chown "root:${HEROINE_DEPLOY_USER}" "${HEROINE_APP_ROOT}/shared"
  run chmod 0710 "${HEROINE_APP_ROOT}/shared"

  # Logs directory owned by runtime app user/group for systemd backend output.
  run chown "${HEROINE_APP_USER}:${HEROINE_APP_GROUP}" "${HEROINE_APP_ROOT}/logs"
  run chmod 0750 "${HEROINE_APP_ROOT}/logs"

  # Staged releases are created by the deploy account and read by the app user.
  run chgrp "$HEROINE_APP_GROUP" "$HEROINE_RELEASES_DIR"
}

# --- 3. current symlink -----------------------------------------------------

prepare_current_symlink() {
  if [[ -L "${HEROINE_APP_ROOT}/current" ]]; then
    log INFO "current symlink already exists -> $(readlink -f "${HEROINE_APP_ROOT}/current")"
  else
    [[ -n "$RESOLVED_SEED_PATH" ]] || die "cannot seed current symlink without a validated seed release"
    run ln -sfn "$RESOLVED_SEED_PATH" "${HEROINE_APP_ROOT}/current"
    run chown -h "${HEROINE_DEPLOY_USER}:${HEROINE_APP_GROUP}" "${HEROINE_APP_ROOT}/current"
    log INFO "seeded current -> $RESOLVED_SEED_PATH"
  fi

  # Keep legacy /opt/heroine-ev/frontend path working and pointing at current/.
  run ln -sfn "current/frontend" "${HEROINE_APP_ROOT}/frontend"
}

# --- 4. systemd units -------------------------------------------------------

install_units() {
  if [[ "$APPLY" == "1" ]]; then
    is_valid_release_dir "${HEROINE_APP_ROOT}/current" \
      || die "current release is incomplete (missing backend/app.jar or frontend/.next); refusing to install/switch units"
  fi
  run install -m 0644 -o root -g root "${SCRIPT_DIR}/heroine-ev-backend.service" "/etc/systemd/system/${BACKEND_SERVICE}"
  run install -m 0644 -o root -g root "${SCRIPT_DIR}/heroine-ev-frontend.service" "/etc/systemd/system/${FRONTEND_SERVICE}"
  run systemctl daemon-reload
  run systemctl enable "$BACKEND_SERVICE" "$FRONTEND_SERVICE"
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
  local had_pm2=0
  if detect_pm2_heroine; then
    had_pm2=1
  else
    log INFO "PM2 process heroine_ev not present; no PM2 migration needed"
  fi

  if [[ "$APPLY" != "1" ]]; then
    run systemctl restart "$BACKEND_SERVICE"
    if (( had_pm2 == 1 )); then
      log DRY "pm2 stop heroine_ev (retain definition until systemd health verified)"
    fi
    run systemctl enable --now "$FRONTEND_SERVICE"
    if (( had_pm2 == 1 )); then
      log DRY "verify 127.0.0.1:${FRONTEND_PORT} healthy -> then pm2 delete heroine_ev && pm2 save"
    fi
    return 0
  fi

  systemctl restart "$BACKEND_SERVICE" || die "failed to start $BACKEND_SERVICE"

  if (( had_pm2 == 1 )); then
    # Stop PM2 to free port 3003 without deleting it yet so rollback is immediate if systemd fails.
    pm2 stop heroine_ev || die "failed to stop PM2 heroine_ev"
  fi

  if ! systemctl enable --now "$FRONTEND_SERVICE"; then
    if (( had_pm2 == 1 )); then
      log ERROR "systemd $FRONTEND_SERVICE failed to start; restoring PM2 heroine_ev"
      pm2 start heroine_ev || true
    fi
    die "failed to start $FRONTEND_SERVICE"
  fi

  local healthy=0 i
  for i in 1 2 3 4 5 6 7 8 9 10; do
    if [[ "$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 "http://127.0.0.1:${FRONTEND_PORT}/" || true)" == "200" ]]; then
      healthy=1
      break
    fi
    sleep 2
  done

  if (( healthy == 0 )); then
    log ERROR "systemd $FRONTEND_SERVICE failed health check on 127.0.0.1:${FRONTEND_PORT}; rolling back"
    systemctl stop "$FRONTEND_SERVICE" || true
    if (( had_pm2 == 1 )); then
      pm2 start heroine_ev || true
    fi
    die "frontend health check failed after systemd switch"
  fi

  if (( had_pm2 == 1 )); then
    pm2 delete heroine_ev
    pm2 save
    log INFO "PM2 heroine_ev removed after systemd $FRONTEND_SERVICE verified healthy"
  fi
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

  systemctl is-active --quiet "$BACKEND_SERVICE" || { log ERROR "backend unit is not active"; failed=1; }
  systemctl is-active --quiet "$FRONTEND_SERVICE" || { log ERROR "frontend unit is not active"; failed=1; }
  systemctl is-enabled --quiet "$BACKEND_SERVICE" || { log ERROR "backend unit is not enabled"; failed=1; }
  systemctl is-enabled --quiet "$FRONTEND_SERVICE" || { log ERROR "frontend unit is not enabled"; failed=1; }

  [[ "$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://127.0.0.1:${FRONTEND_PORT}/" || true)" == "200" ]] \
    || { log ERROR "frontend on 127.0.0.1:${FRONTEND_PORT} is not healthy"; failed=1; }
  [[ "$(curl -s --max-time 5 "http://127.0.0.1:${BACKEND_PORT}/actuator/health" || true)" == *'"status":"UP"'* ]] \
    || { log ERROR "backend on 127.0.0.1:${BACKEND_PORT} is not healthy"; failed=1; }

  visudo -cq || { log ERROR "visudo validation failed"; failed=1; }
  sudo -n -l -U "$HEROINE_DEPLOY_USER" 2>/dev/null | grep -q "$BACKEND_SERVICE" \
    || { log ERROR "sudoers rule for $HEROINE_DEPLOY_USER not detected"; failed=1; }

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
inspect_prerequisites_and_state
ensure_app_account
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
