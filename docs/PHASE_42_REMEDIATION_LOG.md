# PHASE 42 — REMEDIATION LOG

1. **P42-01 (`Phase42NotificationAndSecurityTest.java`):** Added deterministic unit/integration tests for `EmailNotificationProvider`, `ProdEmailService`, `SmsNotificationProvider`, `WhatsAppNotificationProvider` (via local `HttpServer`), `NotificationWorker.processBatch(25)`, `NotificationWebhookController`, and `DealerService`.
2. **P42-02 (`Phase41BackendAssuranceTest.java`):** Isolated MockMvc `remoteAddr` (`10.41.0.10`) so repeated test logins do not exhaust `127.0.0.1`'s rate-limiter bucket shared with `SecurityVerificationTest`.
