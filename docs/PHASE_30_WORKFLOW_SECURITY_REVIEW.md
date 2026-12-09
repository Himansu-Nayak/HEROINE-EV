# HEROINE-EV — Phase 30: Workflow Security Review

- **File Reviewed:** `.github/workflows/heroine-ci.yml` (173 lines).
- **Least-Privilege Permissions:** Top-level `permissions: contents: read`; no `write` scopes, no deployment steps, no production secrets, and no `pull_request_target` triggers.
- **Action Pinning & Hygiene:** Uses official `actions/checkout@v4`, `actions/setup-node@v4`, `actions/setup-java@v4` (no third-party security actions). Zero tabs, zero unmasked secret prints.
- **Supply-Chain Findings:**
  - On `feat/heroine-transaction-integrity-reliability` (PR #2): `0` production npm vulnerabilities; `1 low` dev-only `minimatch` advisory (`GHSA-3924-r96c-gp9w`).
  - On `origin/main` (bootstrap base): `npm audit --omit=dev --audit-level=high` flags `zod < 4.6.6` (`GHSA-mrhx-c7xc-m3w5`, `high` severity), which is already resolved to `zod ^4.6.7` in PR #1 / PR #2.
