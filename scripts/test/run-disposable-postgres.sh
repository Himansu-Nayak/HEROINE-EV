#!/usr/bin/env bash
# Starts a run-owned, disposable PostgreSQL 17 cluster and runs the guard-protected
# backend migration test, the disposable guard configuration tests, and the Phase 26
# PostgreSQL integration tests. Mirrors scripts/test/run-disposable-postgres.ps1.
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
pg_bin="${PG_BIN:-/usr/lib/postgresql/17/bin}"
initdb="$pg_bin/initdb"
pg_ctl="$pg_bin/pg_ctl"
psql="$pg_bin/psql"
createdb="$pg_bin/createdb"

run_id="p48-$(date -u +%Y%m%d%H%M%S)-$(openssl rand -hex 16)"
tmp_root="${TMPDIR:-/tmp}"
tmp_root="${tmp_root%/}"
run_root="${tmp_root}/heroine-phase48-${run_id}"
if [[ -e "$run_root" ]]; then
  echo "Unique disposable run directory already exists; refusing reuse." >&2
  exit 1
fi
data_directory="$run_root/data"
password="$(openssl rand -hex 32)"
database="h48_$(openssl rand -hex 6)"
pg_started=0
failure=""

cleanup() {
  local code=$?
  if [[ -n "$failure" ]]; then
    echo "FAILED: $failure" >&2
  fi
  if [[ $pg_started -eq 1 ]]; then
    if ! "$pg_ctl" -D "$data_directory" -m fast -w -t 60 stop >/dev/null 2>&1; then
      if ! "$pg_ctl" -D "$data_directory" -m immediate -w -t 30 stop >/dev/null 2>&1; then
        if [[ -z "$failure" ]]; then
          failure="Could not stop the Phase 48 temporary PostgreSQL instance."
          echo "FAILED: $failure" >&2
        fi
      else
        pg_started=0
      fi
    else
      pg_started=0
    fi
  fi
  if [[ -d "$run_root" ]]; then
    local marker="$run_root/phase48-owner.json"
    if [[ -f "$marker" ]] && grep -q "\"runId\":\"$run_id\"" "$marker" 2>/dev/null; then
      if [[ -e "$data_directory/postmaster.pid" ]]; then
        echo "Temporary cluster did not prove a stopped state; preserving directory for owner review: $run_root" >&2
      else
        rm -rf "$run_root"
      fi
    else
      echo "Temporary run directory preserved because ownership marker validation failed: $run_root" >&2
    fi
  fi
  if [[ -n "$failure" && $code -eq 0 ]]; then
    code=1
  fi
  exit $code
}
trap cleanup EXIT

for tool in "$initdb" "$pg_ctl" "$psql" "$createdb"; do
  if [[ ! -x "$tool" ]]; then
    echo "Required PostgreSQL 17 tool is absent: $tool" >&2
    exit 1
  fi
done

for key in DATABASE_URL PGHOST PGPORT PGDATABASE PGUSER PGPASSWORD PGSERVICE PGSERVICEFILE PGSSLMODE PGOPTIONS SPRING_DATASOURCE_URL; do
  if [[ -n "${!key:-}" ]]; then
    echo "Unexpected inherited $key configuration; refusing ambiguous test target." >&2
    exit 1
  fi
done

mkdir -p "$run_root"
port="$(python3 - <<'PY'
import socket
s = socket.socket()
s.bind(('127.0.0.1', 0))
print(s.getsockname()[1])
s.close()
PY
)"
if [[ "$port" == "5432" ]]; then
  echo "Operating system selected the default PostgreSQL port; refusing it." >&2
  exit 1
fi

owner_marker="$run_root/phase48-owner.json"
printf '{"phase":"48.0.1","runId":"%s","database":"%s","host":"127.0.0.1","port":%s,"dataDirectory":"%s","createdUtc":"%s"}' \
  "$run_id" "$database" "$port" "$data_directory" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$owner_marker"
password_file="$run_root/initdb-password.txt"
printf '%s' "$password" > "$password_file"
chmod 600 "$password_file"

echo "Initializing new PostgreSQL 17 disposable cluster for run $run_id."
"$initdb" -D "$data_directory" -U phase48_owner --pwfile="$password_file" \
  --auth-local=scram-sha-256 --auth-host=scram-sha-256 --encoding=UTF8 --locale=C >/dev/null
rm -f "$password_file"

export PGPASSWORD="$password"
if ! "$pg_ctl" -D "$data_directory" -l "$run_root/postgres.log" \
  -o "-k $run_root -h 127.0.0.1 -p $port" -w start >/dev/null; then
  echo "PostgreSQL 17 failed to start; server log:" >&2
  if [[ -f "$run_root/postgres.log" ]]; then
    cat "$run_root/postgres.log" >&2
  else
    echo "(server log not found at $run_root/postgres.log)" >&2
  fi
  if [[ -e "$data_directory/postmaster.pid" ]]; then
    pg_started=1
  fi
  exit 1
fi
pg_started=1

identity="$("$psql" -X -h 127.0.0.1 -p "$port" -U phase48_owner -d postgres -v ON_ERROR_STOP=1 -At -F '|' \
  -c "SELECT current_setting('server_version_num'), current_setting('server_encoding')")"
if [[ "$identity" != 17*"|UTF8" ]]; then
  echo "Disposable PostgreSQL server identity check failed: $identity" >&2
  exit 1
fi

"$createdb" -h 127.0.0.1 -p "$port" -U phase48_owner -T template0 -E UTF8 "$database"
sql_data_directory="${data_directory//\\//}"
"$psql" -X -h 127.0.0.1 -p "$port" -U phase48_owner -d "$database" -v ON_ERROR_STOP=1 -c \
  "CREATE SCHEMA phase48_guard; CREATE TABLE phase48_guard.phase48_test_identity(singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton), run_id text NOT NULL, data_directory text NOT NULL, database_name text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()); INSERT INTO phase48_guard.phase48_test_identity(singleton,run_id,data_directory,database_name) VALUES(true,'$run_id','$sql_data_directory','$database');"
unset PGPASSWORD

export HEROINE_TEST_MODE=disposable-postgres
export HEROINE_TEST_RUN_ID="$run_id"
export HEROINE_TEST_DB_NAME="$database"
export HEROINE_TEST_DB_HOST=127.0.0.1
export HEROINE_TEST_DB_PORT="$port"
export HEROINE_TEST_PGDATA="$data_directory"
export HEROINE_TEST_OWNER_MARKER="$owner_marker"
export HEROINE_TEST_PSQL="$psql"
export DB_HOST=127.0.0.1
export DB_PORT="$port"
export DB_NAME="$database"
export DB_USERNAME=phase48_owner
export DB_PASSWORD="$password"
export OTP_HASH_SECRET="$(openssl rand -hex 32)"
export RESEND_API_KEY=re_test_mock_key
export RESEND_FROM_EMAIL='Heroine-EV Test <noreply@example.invalid>'

cd "$repo_root"
node --test tests/phase48_disposable_postgres_guard.test.mjs
mvn -f backend/pom.xml -B -Pdisposable-postgres -Dtest=PostgresMigrationVerificationTest test
node --test tests/phase26_postgres_integration.test.mjs

echo "Disposable PostgreSQL run completed and its owned temporary directory was removed."
