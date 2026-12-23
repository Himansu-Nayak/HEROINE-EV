# HEROINE-EV — Deployment Migration Scanner Fix Report

**Branch:** `fix/deploy-java-flyway-migration-discovery` (branched from `origin/main` `1e6f77a32cff02c3ffa143195d8e60f3035010db`)  
**Production Host / DB:** `200.97.161.128` / `heroine_ev_db` (active release `20261223T110302Z-1e6f77a32cff`, Flyway `V1`–`V18` + `V17.1` applied)

---

## 1. Root Cause
- `deployment/scripts/lib/jar.mjs` previously matched only `.sql` files (`V<ver>__<desc>.sql`) inside `BOOT-INF/classes/db/migration/`.
- Compiled Java Flyway migrations such as `BOOT-INF/classes/db/migration/V17_1__SerializedHistoryImmutabilityTriggers.class` were ignored, causing `check-migrations.sh` and `health-check.sh` to report `17.1` as an applied migration missing from the release JAR.

## 2. Fix Implemented
- Updated `deployment/scripts/lib/jar.mjs`:
  - `SQL_MIGRATION_RE`: `/^(?:BOOT-INF\/classes\/)?db\/migration\/V(\d+(?:\.\d+)*)__([^/]+)\.sql$/`
  - `JAVA_MIGRATION_RE`: `/^(?:BOOT-INF\/classes\/)?db\/migration\/V(\d+(?:_\d+)*)__([^/$]+)\.class$/`
  - Normalizes Java version underscores (`V17_1` → `17.1`), preserves exact class description (`SerializedHistoryImmutabilityTriggers`), excludes nested `$` classes and non-migration classes, sorts numerically (`17`, `17.1`, `18`), and throws an error on duplicate versions.
- Added `deployment/scripts/test-migration-scanner.mjs` and `deployment/scripts/test-check-migrations.sh`, wired into `.github/workflows/heroine-ci.yml` (including real-JAR verification on the packaged Spring Boot JAR).
