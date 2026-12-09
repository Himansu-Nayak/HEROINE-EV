# HEROINE-EV — Phase 26: Transactional Notification Outbox

- **Implementation:** `src/lib/email/outbox-service.ts` backed by `notification_outbox` (`V13`).
- **States:** `PENDING -> PROCESSING -> DELIVERED`, with failure states `RETRY_PENDING` (exponential backoff) and `FAILED_FINAL` (after `max_attempts`).
- **Concurrency & Crash Recovery:** `processNotificationOutboxBatch` claims due rows using `SELECT ... FOR UPDATE SKIP LOCKED` and reclaims abandoned `PROCESSING` rows whose `claimed_at` lease has expired.
- **Provider Constraints:** Resend remains in mock-transport mode for tests; SMS dispatch remains disabled pending owner DLT/provider approval. Plaintext OTPs and secrets are never stored in `notification_outbox`.
