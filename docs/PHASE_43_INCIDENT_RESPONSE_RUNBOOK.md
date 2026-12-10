# PHASE 43 — INCIDENT RESPONSE RUNBOOK

1. **Backend Unavailable (Next.js returns HTTP `503`):** Inspect `/actuator/health`, check `DB_HOST`/`DB_USERNAME`/`DB_PASSWORD`, inspect Java logs via `requestId` MDC.
2. **PostgreSQL Unavailable / Connection Pool Exhausted:** Verify `pg_isready`, active connections (`pg_stat_activity`), and Flyway lock table.
3. **Notification Delivery Failure / Worker Interruption:** Inspect `notification_events` (`status IN ('FAILED', 'DEAD_LETTER', 'NOT_CONFIGURED')`), verify SMTP/Resend/DLT env vars, and trigger `NotificationWorker.processBatch`.
4. **High Auth/Rate-Limit Error Rate (`401`/`429`):** Correlate `X-Request-ID` with `audit_logs` (`LOGIN_FAILED`, `ACCOUNT_LOCKED`) and `RateLimiterService`.
5. **Payment Webhook Failures (`401`/`409`):** Verify `X-Webhook-Signature` secret rotation and replay window without manually marking `HELD` reservations `PAID`.
