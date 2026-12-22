# HEROINE-EV — Phase 26: Idempotency Architecture

- **Implementation:** `src/lib/operations/idempotency.ts` backed by `api_idempotency_records` (`V13`).
- **Scope & Fingerprint:** Scoped by `(caller_scope, operation_type, idempotency_key)` with canonicalized SHA-256 `request_fingerprint`.
- **Semantics:**
  - `COMPLETED` + same fingerprint -> `REPLAY` cached status & JSON body.
  - Same key + different fingerprint -> `CONFLICT_MISMATCH` (HTTP `409`).
  - `PROCESSING` within lease (30s) -> `IN_PROGRESS` (HTTP `409`).
  - `FAILED_RETRYABLE` or expired lease -> `ACQUIRED` for safe retry.
- **Order of Operations:** API routes acquire idempotency lock *before* consuming the single-use OTP grant so network-timeout retries replay cleanly without false OTP-replay errors.
