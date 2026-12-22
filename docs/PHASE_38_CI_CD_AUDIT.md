# PHASE 38 — CI/CD AUDIT

- `.github/workflows/heroine-ci.yml` defines `frontend-ci`, `backend-ci` (Java 21), `postgres-17-integration`, `security-hygiene`, and `ci-acceptance-gate` (`if: always()`).
- Third-party actions pinned to immutable commit SHAs; `permissions: contents: read`; concurrency cancellation enabled.
- `ci-acceptance-gate` prevents silent skips or failures from producing a green workflow run.
