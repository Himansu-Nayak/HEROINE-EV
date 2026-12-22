# HEROINE-EV — Phase 36: Welcome Email Acceptance

- **Backend Integration (`Phase36SecurityRegressionTest.verifyEmailQueuesWelcomeEventOnceAndResetInvalidatesAllTokens`):**
  - Confirmed `AuthService.verifyEmail` transitions `PENDING_VERIFICATION -> ACTIVE` and queues exactly `1` `WELCOME_EMAIL` event in `notification_events` with idempotency key `welcome:<userId>`.
- **Provider Delivery Distinction:**
  - Local `DevEmailService` / H2 & PostgreSQL event queueing: **PASS**.
  - External inbox delivery via SMTP / Resend: **BLOCKED** pending owner SMTP/Resend credentials.
