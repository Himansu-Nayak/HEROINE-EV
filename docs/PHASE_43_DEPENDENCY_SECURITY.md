# PHASE 43 — DEPENDENCY SECURITY REPORT

- **Production Dependencies (`npm audit --omit=dev --audit-level=high`):** `found 0 vulnerabilities` (`PROD_AUDIT_RC=0`), `zod@^4.6.7`.
- **Full Dependencies (`npm audit --audit-level=high`):** `1` **low**-severity dev-only advisory (`minimatch 11.0.6 - 11.0.9`, `GHSA-3924-r96c-gp9w` under `@typescript-eslint/typescript-estree/node_modules/minimatch`); `0` moderate/high/critical vulnerabilities (`FULL_AUDIT_RC=0`).
- **GitHub Actions:** `actions/checkout`, `actions/setup-node`, and `actions/setup-java` pinned to immutable commit SHAs.
