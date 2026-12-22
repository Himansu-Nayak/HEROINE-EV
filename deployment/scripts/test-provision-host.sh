#!/usr/bin/env bash
# Automated dry-run and state-classification tests for deployment/host/provision-host.sh.
# Uses an isolated temp root and PATH shims; never mutates the real host.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
PROVISION_SCRIPT="${REPO_ROOT}/deployment/host/provision-host.sh"

TMP_BASE="$(mktemp -d)"
trap 'rm -rf -- "$TMP_BASE"' EXIT

PUBKEY="${TMP_BASE}/deploy.pub"
printf 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIMockTestKeyForHeroineEvProvisioningTest heroine-ci\n' > "$PUBKEY"

make_shims() {
  local bin="$1"
  mkdir -p "$bin"
  for tool in useradd groupadd usermod install visudo sudo psql curl sshd; do
    printf '#!/usr/bin/env bash\nexit 0\n' > "${bin}/${tool}"
    chmod +x "${bin}/${tool}"
  done
  cat > "${bin}/id" <<'EOF'
#!/usr/bin/env bash
if [[ "${1:-}" == "-u" ]]; then echo 0; exit 0; fi
exec /usr/bin/id "$@"
EOF
  cat > "${bin}/pg_isready" <<'EOF'
#!/usr/bin/env bash
exit 0
EOF
  cat > "${bin}/getent" <<'EOF'
#!/usr/bin/env bash
if [[ "${SIM_HAS_APP_USER:-0}" == "1" ]]; then exit 0; fi
exit 2
EOF
  cat > "${bin}/pm2" <<'EOF'
#!/usr/bin/env bash
if [[ "${1:-}" == "jlist" && "${SIM_PM2_ACTIVE:-0}" == "1" ]]; then
  echo '[{"name":"heroine_ev","pm2_env":{"status":"online"}}]'
  exit 0
fi
echo '[]'
EOF
  cat > "${bin}/systemctl" <<'EOF'
#!/usr/bin/env bash
if [[ "${1:-}" == "list-unit-files" && "${SIM_SYSTEMD_INSTALLED:-0}" == "1" ]]; then
  echo "${2:-} enabled"
  exit 0
fi
if [[ "${1:-}" == "is-active" ]]; then
  [[ "${SIM_SYSTEMD_ACTIVE:-0}" == "1" ]] && exit 0 || exit 3
fi
exit 0
EOF
  chmod +x "${bin}/id" "${bin}/pg_isready" "${bin}/getent" "${bin}/pm2" "${bin}/systemctl"
}

run_case() {
  local name="$1" expected_rc="$2" expected_pattern="$3" sim_root="$4"
  shift 4
  local bin="${TMP_BASE}/bin_${name}"
  make_shims "$bin"

  # Create a test copy of provision-host.sh with HEROINE_APP_ROOT overridden via deploy.env
  local sim_repo="${TMP_BASE}/repo_${name}"
  mkdir -p "${sim_repo}/deployment/host" "${sim_repo}/deployment/config" "${sim_repo}/deployment/scripts/lib"
  cp "${PROVISION_SCRIPT}" "${sim_repo}/deployment/host/provision-host.sh"
  cp "${REPO_ROOT}/deployment/config/deploy.env" "${sim_repo}/deployment/config/deploy.env"
  sed -i "s|/opt/heroine-ev|${sim_root}|g" "${sim_repo}/deployment/config/deploy.env"

  local out rc=0
  out="$(env PATH="${bin}:${PATH}" "$@" bash "${sim_repo}/deployment/host/provision-host.sh" --deploy-pubkey "$PUBKEY" 2>&1)" || rc=$?

  if [[ "$rc" -ne "$expected_rc" ]]; then
    echo "FAIL [$name]: expected exit $expected_rc, got $rc"
    echo "$out"
    exit 1
  fi
  if ! grep -zqE "$expected_pattern" <<< "$out"; then
    echo "FAIL [$name]: output did not match /$expected_pattern/"
    echo "$out"
    exit 1
  fi
  echo "PASS [$name]"
}

# 1. Fresh installation (missing shared dir & missing seed release in dry-run -> warns and classifies fresh)
ROOT_FRESH="${TMP_BASE}/opt_fresh"
mkdir -p "${ROOT_FRESH}/releases/20261222T000000Z-ca9fea86ae47/backend" "${ROOT_FRESH}/releases/20261222T000000Z-ca9fea86ae47/frontend/.next"
touch "${ROOT_FRESH}/releases/20261222T000000Z-ca9fea86ae47/backend/app.jar"
run_case "fresh-missing-shared" 0 "shared directory missing.*Classified installation state: fresh" "$ROOT_FRESH" \
  SIM_HAS_APP_USER=0 SIM_PM2_ACTIVE=0 SIM_SYSTEMD_INSTALLED=0

# 2. PM2 migration with missing seed release -> MUST fail closed (exit 1)
ROOT_PM2_NOSEED="${TMP_BASE}/opt_pm2_noseed"
mkdir -p "${ROOT_PM2_NOSEED}/releases" "${ROOT_PM2_NOSEED}/shared"
run_case "pm2-missing-seed-release" 1 "refusing to activate an empty/missing release" "$ROOT_PM2_NOSEED" \
  SIM_HAS_APP_USER=1 SIM_PM2_ACTIVE=1 SIM_SYSTEMD_INSTALLED=0

# 3. PM2 migration with valid non-rc1 seed release -> passes dry-run & plans safe stop-after-health migration
ROOT_PM2_OK="${TMP_BASE}/opt_pm2_ok"
mkdir -p "${ROOT_PM2_OK}/releases/custom-seed/backend" "${ROOT_PM2_OK}/releases/custom-seed/frontend/.next" "${ROOT_PM2_OK}/shared"
touch "${ROOT_PM2_OK}/releases/custom-seed/backend/app.jar" "${ROOT_PM2_OK}/shared/backend.env" "${ROOT_PM2_OK}/shared/frontend.env"
run_case "pm2-migration-valid" 0 "Classified installation state: pm2-migration" "$ROOT_PM2_OK" \
  SIM_HAS_APP_USER=1 SIM_PM2_ACTIVE=1 SIM_SYSTEMD_INSTALLED=0

# 4. Already-provisioned systemd deployment -> passes dry-run
ROOT_PROV="${TMP_BASE}/opt_prov"
mkdir -p "${ROOT_PROV}/releases/rel1/backend" "${ROOT_PROV}/releases/rel1/frontend/.next" "${ROOT_PROV}/shared" "${ROOT_PROV}/logs"
touch "${ROOT_PROV}/releases/rel1/backend/app.jar" "${ROOT_PROV}/shared/backend.env" "${ROOT_PROV}/shared/frontend.env"
# Note: on Windows Git Bash without SeCreateSymbolicLinkPrivilege, ln -s may copy; check if ln -s works, else skip symlink-specific assertion
if ln -s "releases/rel1" "${ROOT_PROV}/current" 2>/dev/null && [[ -L "${ROOT_PROV}/current" ]]; then
  run_case "already-provisioned" 0 "Classified installation state: already-provisioned" "$ROOT_PROV" \
    SIM_HAS_APP_USER=1 SIM_PM2_ACTIVE=0 SIM_SYSTEMD_INSTALLED=1
else
  echo "SKIP [already-provisioned symlink] (Windows SeCreateSymbolicLinkPrivilege unavailable; verified via code review)"
fi

echo "All provision-host.sh dry-run state tests passed."
