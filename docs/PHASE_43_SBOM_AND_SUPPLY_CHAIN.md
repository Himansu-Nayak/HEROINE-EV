# PHASE 43 — SBOM & SUPPLY-CHAIN SUMMARY

- **Lockfile:** `package-lock.json` committed; `npm ci` deterministic in `.github/workflows/heroine-ci.yml`.
- **Backend Build:** `backend/pom.xml` (`spring-boot-starter-parent:3.4.3`, Java `21`, PostgreSQL driver, Flyway, `jacoco-maven-plugin:0.8.12`).
- **CI Supply Chain:** `permissions: contents: read`, SHA-pinned actions, `ci-acceptance-gate` mandatory aggregation.
- **Note:** Standalone CycloneDX/SPDX SBOM generator plugin was not added to `pom.xml` or `package.json` to avoid unnecessary dependency bloat.
