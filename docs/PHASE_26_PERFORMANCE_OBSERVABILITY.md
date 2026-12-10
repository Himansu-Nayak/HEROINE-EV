# HEROINE-EV — Phase 26: Performance & Observability

- **Indexing:** `V13` adds targeted indexes for OTP grant lookup (`email_hash, purpose`), expiry sweeps (`expires_at`), service queues (`district_id, workflow_status`), audit timelines (`entity_type, entity_code, created_at`), and outbox polling (`status, next_retry_at`).
- **Connection Pooling:** `pg-pool.ts` uses a shared singleton `Pool` (`max: 10`, `idleTimeoutMillis: 30_000`) and exposes `closePgPool()` for clean test teardown.
- **Redacted Logging & Correlation:** Structured logs mask recipient emails (`maskEmail`), carry `req=<requestId>` correlation IDs, and never log plaintext OTPs, secrets, or full verification tokens.
