# PHASE 42 — NOTIFICATION COVERAGE RECONCILIATION

- **Clarification:** Uninstrumented E2E JVM execution (`tests/phase37_fullstack_e2e.mjs` against PostgreSQL 17 + local SMTP sink) is **NOT** counted in Maven JaCoCo coverage.
- **Deterministic Maven Coverage Added (`Phase42NotificationAndSecurityTest.java`):**
  - Mocked `JavaMailSender` for `ProdEmailService` & `EmailNotificationProvider` (`DELIVERED`, `FAILED_RETRYABLE`, `NOT_CONFIGURED`).
  - Local `com.sun.net.httpserver.HttpServer` for `SmsNotificationProvider` & `WhatsAppNotificationProvider` (`DELIVERED`, `FAILED_RETRYABLE`, `FAILED_PERMANENT`, `NOT_CONFIGURED`).
  - Explicit `notificationWorker.processBatch(25)` execution (independent of `worker-delay-ms: 600000` in `application-test.yml`).
  - Result: `com.heroine.ev.notification.providers` branch coverage rose from `15.4%` to **`64.1%`** (`90.5%` line), and `com.heroine.ev.notification` rose from `43.8%` to **`54.5%`** (`86.5%` line).
