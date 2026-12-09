# HEROINE-EV — Phase 35: Notification Acceptance

- **WELCOME_EMAIL:** Queued idempotently (`welcome:<userId>`) in `AuthService.verifyEmail` upon first account activation.
- **ProdEmailService:** Now queues durable `NotificationEvent` entries in `notification_events` when SMTP is unconfigured or throws an exception.
- **Webhook Channel Isolation:** `NotificationWebhookController` rejects cross-channel callbacks (`ignored_channel_mismatch`).
- **Delivery Status:** External inbox delivery remains **BLOCKED** pending owner SMTP/Resend credentials.
