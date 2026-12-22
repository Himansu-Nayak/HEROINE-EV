# HEROINE-EV — Phase 36: Notification Failure & Webhook Tests

- **Channel Isolation (`Phase36SecurityRegressionTest.webhookRejectsChannelMismatch`):**
  - Signed HMAC-SHA256 callback sent to `/api/v1/webhooks/notifications/sms` for an `EMAIL` event returned `ignored_channel_mismatch` and left `NotificationEvent.status = "SENT"` unchanged.
- **SMTP Failure & Unconfigured Persistence (`ProdEmailService`):** Records durable `NotificationEvent` entries (`NOT_CONFIGURED` / `DISPATCH_FAILED`) instead of silently dropping failures.
- **Retry & Dead-Letter Exhaustion (`Phase19NotificationAndAutomationTest`):** Verified backoff scheduling and `DEAD_LETTER` transition after `max_attempts`.
