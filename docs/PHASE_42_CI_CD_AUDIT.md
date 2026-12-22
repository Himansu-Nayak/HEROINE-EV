# PHASE 42 — CI/CD AUDIT

- `.github/workflows/heroine-ci.yml` defines `frontend-ci`, `backend-ci` (Java 21), `postgres-17-integration`, `security-hygiene`, and `ci-acceptance-gate` (`if: always()`), with `contents: read` and SHA-pinned actions.
- Remote GitHub Actions execution remains **BLOCKED** under the push/merge freeze.
