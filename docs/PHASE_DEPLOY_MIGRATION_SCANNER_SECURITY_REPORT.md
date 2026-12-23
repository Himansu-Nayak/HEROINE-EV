# HEROINE-EV — Deployment Migration Scanner Security Report

**Branch:** `fix/deploy-java-flyway-migration-discovery`

- **Fail-Closed Guarantees Preserved:** `check-migrations.sh`, `health-check.sh`, and `rollback.sh` continue to fail closed on failed rows, description mismatches, missing applied migrations, unapproved pending migrations, and schema-ahead rollbacks.
- **Strict Package & Class Boundary:** `JAVA_MIGRATION_RE` matches only top-level `V<digits>[_<digits>]__<desc>.class` entries directly under `(BOOT-INF/classes/)?db/migration/` (rejecting nested `$` classes, `test-classes/`, and arbitrary application classes).
- **Duplicate Version Protection:** Duplicate migration versions across `.sql` and `.class` entries fail immediately rather than silently overwriting.
