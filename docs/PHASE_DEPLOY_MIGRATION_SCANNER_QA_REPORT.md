# HEROINE-EV — Deployment Migration Scanner QA Report

**Branch:** `fix/deploy-java-flyway-migration-discovery`

- **Unit Tests (`deployment/scripts/test-migration-scanner.mjs`)**: Verifies SQL discovery, compiled Java discovery (`V17_1` → `17.1`), exclusion of nested `$` classes / non-migration classes / `test-classes`, numeric sorting (`1, 2, 17, 17.1, 18`), duplicate-version rejection, and real Spring Boot JAR validation (`V1`–`V18` + `V17.1` exactly once).
- **Linux Migration-Gate & Rollback Tests (`deployment/scripts/test-check-migrations.sh`)**: Simulates `flyway_schema_history` containing `V1`–`V18` + `V17.1` and verifies `--print-jar`, current DB pass (`applied=19, artifact=19, pending=0`), missing `V17.1` rejection, description mismatch rejection, pending `V19` approval gate, and `rollback.sh` schema-ahead rejection on an older `V16` JAR.
- **Production State:** Untouched during implementation (`20261223T110302Z-1e6f77a32cff` remains active on `200.97.161.128`).
