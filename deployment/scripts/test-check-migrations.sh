#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

# Mock psql + load_config environment for isolated migration-gate testing
MOCK_BIN="$TMP_DIR/bin"
mkdir -p "$MOCK_BIN" "$TMP_DIR/state"

cat > "$MOCK_BIN/psql" << 'EOF'
#!/usr/bin/env bash
cat << 'TSV'
1	create foundation tables	t
2	create customer tables	t
3	create vehicle catalog tables	t
4	extend identity and rbac	t
5	create auth tokens and sessions	t
6	create dealer and crm tables	t
7	create test rides and reservations	t
8	phase18 crm operations	t
9	phase19 notification infrastructure	t
10	resend persistence hardening	t
11	phase21 commerce orders payments	t
12	phase23 operations inventory service	t
13	phase26 transaction integrity	t
14	phase54 erp accounting inventory procurement	t
15	phase55 user invitations and demo isolation	t
16	phase56 persistent demo workspace	t
17	phase57 1 serialized vehicle inventory	t
17.1	SerializedHistoryImmutabilityTriggers	t
18	phase57 1 4 component events and current state	t
TSV
EOF
chmod +x "$MOCK_BIN/psql"

cat > "$TMP_DIR/deploy.env" << EOF
HEROINE_DEPLOY_DIR="$TMP_DIR/state"
HEROINE_RELEASES_DIR="$TMP_DIR/releases"
HEROINE_CURRENT_LINK="$TMP_DIR/current"
FRONTEND_SERVICE="heroine-ev-frontend.service"
BACKEND_SERVICE="heroine-ev-backend.service"
DB_HOST="127.0.0.1"
DB_PORT="5432"
DB_NAME="heroine_ev_db"
DB_BACKUP_USER="heroine_backup"
DB_BACKUP_ENV="$TMP_DIR/db-backup.env"
EOF

cat > "$TMP_DIR/db-backup.env" << EOF
PGPASSWORD=test-only-unused
EOF
chmod 600 "$TMP_DIR/db-backup.env"
export HEROINE_CONFIG_FILE="$TMP_DIR/deploy.env"
export DB_BACKUP_ENV="$TMP_DIR/db-backup.env"
export PATH="$MOCK_BIN:$PATH"

make_jar() {
  local out_jar="$1" mode="$2"
  python3 - "$out_jar" "$mode" << 'PY'
import sys, zipfile
out_jar, mode = sys.argv[1], sys.argv[2]
base = [
    (1, "create_foundation_tables"),
    (2, "create_customer_tables"),
    (3, "create_vehicle_catalog_tables"),
    (4, "extend_identity_and_rbac"),
    (5, "create_auth_tokens_and_sessions"),
    (6, "create_dealer_and_crm_tables"),
    (7, "create_test_rides_and_reservations"),
    (8, "phase18_crm_operations"),
    (9, "phase19_notification_infrastructure"),
    (10, "resend_persistence_hardening"),
    (11, "phase21_commerce_orders_payments"),
    (12, "phase23_operations_inventory_service"),
    (13, "phase26_transaction_integrity"),
    (14, "phase54_erp_accounting_inventory_procurement"),
    (15, "phase55_user_invitations_and_demo_isolation"),
    (16, "phase56_persistent_demo_workspace"),
]
with zipfile.ZipFile(out_jar, "w") as zf:
    for v, d in base:
        zf.writestr(f"BOOT-INF/classes/db/migration/V{v}__{d}.sql", "-- sql")
    if mode != "older_v16":
        zf.writestr("BOOT-INF/classes/db/migration/V17__phase57_1_serialized_vehicle_inventory.sql", "-- sql")
        if mode == "current":
            zf.writestr("BOOT-INF/classes/db/migration/V17_1__SerializedHistoryImmutabilityTriggers.class", b"\xca\xfe\xba\xbe")
            zf.writestr("BOOT-INF/classes/db/migration/V17_1__SerializedHistoryImmutabilityTriggers$1.class", b"\xca\xfe\xba\xbe")
        elif mode == "mismatch_17_1":
            zf.writestr("BOOT-INF/classes/db/migration/V17_1__WrongDescription.class", b"\xca\xfe\xba\xbe")
        zf.writestr("BOOT-INF/classes/db/migration/V18__phase57_1_4_component_events_and_current_state.sql", "-- sql")
    if mode == "pending_v19":
        zf.writestr("BOOT-INF/classes/db/migration/V17_1__SerializedHistoryImmutabilityTriggers.class", b"\xca\xfe\xba\xbe")
        zf.writestr("BOOT-INF/classes/db/migration/V19__future_feature.sql", "-- sql")
    zf.writestr("BOOT-INF/classes/com/heroine/ev/HeroineEvApplication.class", b"\xca\xfe\xba\xbe")
PY
}

JAR_CURRENT="$TMP_DIR/current.jar"
JAR_MISSING="$TMP_DIR/missing.jar"
JAR_MISMATCH="$TMP_DIR/mismatch.jar"
JAR_PENDING="$TMP_DIR/pending.jar"
JAR_OLDER="$TMP_DIR/older.jar"

make_jar "$JAR_CURRENT" "current"
make_jar "$JAR_MISSING" "missing_17_1"
make_jar "$JAR_MISMATCH" "mismatch_17_1"
make_jar "$JAR_PENDING" "pending_v19"
make_jar "$JAR_OLDER" "older_v16"

# 1. --print-jar lists 17.1 exactly once
print_out="$(bash "$SCRIPT_DIR/check-migrations.sh" --print-jar "$JAR_CURRENT")"
grep -qx '17.1	SerializedHistoryImmutabilityTriggers' <<<"$print_out"
[[ "$(grep -c '^17\.1	' <<<"$print_out")" == "1" ]]

# 2. Current DB (V1-V18 + V17.1) matches current JAR cleanly
bash "$SCRIPT_DIR/check-migrations.sh" --jar "$JAR_CURRENT"

# 3. Missing V17.1 must fail closed
if bash "$SCRIPT_DIR/check-migrations.sh" --jar "$JAR_MISSING" 2>/dev/null; then
  echo "ERROR: expected missing V17.1 jar to fail" >&2
  exit 1
fi

# 4. Description mismatch must fail closed
if bash "$SCRIPT_DIR/check-migrations.sh" --jar "$JAR_MISMATCH" 2>/dev/null; then
  echo "ERROR: expected description mismatch jar to fail" >&2
  exit 1
fi

# 5. Pending V19 fails without --allow-pending and passes with --allow-pending 19
if bash "$SCRIPT_DIR/check-migrations.sh" --jar "$JAR_PENDING" 2>/dev/null; then
  echo "ERROR: expected pending V19 without --allow-pending to fail" >&2
  exit 1
fi
bash "$SCRIPT_DIR/check-migrations.sh" --jar "$JAR_PENDING" --allow-pending 19

# 6. Rollback schema drift check rejects older V16 jar when DB has V17, V17.1, V18
if bash -c "source '$SCRIPT_DIR/rollback.sh'; HEROINE_SCRIPT_DIR='$SCRIPT_DIR'; check_schema_drift '$JAR_OLDER' 0" 2>/dev/null; then
  echo "ERROR: expected rollback schema drift check to reject older V16 jar" >&2
  exit 1
fi

echo "test-check-migrations: ALL PASSED"
