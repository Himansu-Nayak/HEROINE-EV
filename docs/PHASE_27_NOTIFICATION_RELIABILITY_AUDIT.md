# HEROINE-EV — Phase 27: Notification Outbox Reliability Audit

- **File Audited:** `src/lib/email/outbox-service.ts`.
- **Verified Lifecycle:** `PENDING -> PROCESSING -> DELIVERED`, with `PROCESSING -> RETRY_PENDING` (exponential backoff) and `PROCESSING -> FAILED_FINAL` (when `attempts >= max_attempts`).
- **Concurrency & Crash Recovery:** `FOR UPDATE SKIP LOCKED` claims rows across concurrent workers without double-delivery (`phase26_postgres_integration.test.mjs`). Stale `PROCESSING` rows (`claimed_at < now - leaseMs`) are reclaimed automatically.
- **Finding & Fix (MEDIUM):** Previously, Next.js only called `processNotificationOutboxBatch` inline after booking creation, leaving no Next.js endpoint to drain `RETRY_PENDING` or crashed `PROCESSING` rows. Added `src/app/api/admin/outbox/process/route.ts` protected by backend `/auth/me` (`ADMIN` or `OPERATIONS_MANAGER` role check).
- **Provider Constraints:** Resend remains mocked in tests; SMS remains disabled; zero plaintext OTPs or secrets stored in `notification_outbox`.
