# PHASE 37 — NOTIFICATION OUTBOX & REAL EMAIL DELIVERY ACCEPTANCE

**Test Harness:** `tests/phase37_fullstack_e2e.mjs` (`ProdEmailService` + `NotificationWorker` + `EmailNotificationProvider` + Local SMTP Sink `127.0.0.1:2525`)

## Observed Evidence
1. **Verification Email (`VERIFY_EMAIL`):** Dispatched via `JavaMailSender` (`ProdEmailService`) over SMTP (`127.0.0.1:2525`) with `From: noreply@heroineev.com`, valid `?token=` link, and captured as raw MIME payload.
2. **Welcome Email (`WELCOME_EMAIL`):** Queued idempotently in `notification_events` upon email verification, claimed by `NotificationWorker` (`worker-delay-ms=1000`), and delivered via `EmailNotificationProvider`.
3. **Database State:** `notification_events` updated to `status = 'DELIVERED'` for `WELCOME_EMAIL`; exactly `1` welcome email captured in SMTP sink (no duplicates).
4. **Password Reset Email (`PASSWORD_RESET`):** Dispatched via `JavaMailSender` (`ProdEmailService`) over SMTP with valid `/account/reset-password?token=` link.
5. **SMS / Live External Email:** Kept disabled/isolated per strict production freeze (no live Resend/SMS calls).

## Verdict
**PASS (Controlled Local SMTP Delivery & PostgreSQL Outbox Verified)**
