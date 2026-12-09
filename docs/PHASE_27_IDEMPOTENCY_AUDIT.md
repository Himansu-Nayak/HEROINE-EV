# HEROINE-EV — Phase 27: Idempotency Audit

- **File Audited:** `src/lib/operations/idempotency.ts`.
- **Verified Semantics:**
  - Scoped by `(caller_scope, operation_type, idempotency_key)`.
  - Canonical SHA-256 `request_fingerprint` rejects mismatched payloads with `CONFLICT_MISMATCH` (`409`).
  - Concurrent in-flight requests within the 30s lease return `IN_PROGRESS` (`409`); expired leases or `FAILED_RETRYABLE` records allow safe retry.
  - Completed records replay exact `response_status` and `response_body_json` across simulated restarts (`HEROINE-EV_TEST`).
- **Finding (INFORMATIONAL):** Order of operations in `/api/reservations` and `/api/test-rides` acquires the idempotency lock *before* consuming the single-use OTP grant so network-timeout retries replay cleanly.
