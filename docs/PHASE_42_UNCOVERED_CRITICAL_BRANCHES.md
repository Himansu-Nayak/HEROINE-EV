# PHASE 42 — UNCOVERED CRITICAL BRANCHES

1. **`AuthService` / `CsrfHeaderFilter`:** Defensive null-trimming, expired-token clock-edge, and multi-origin fallback branches; core login, verification, reset, session revocation, and CSRF enforcement paths are covered (`80.7%`–`91.5%` line).
2. **`AdminBusinessController` / `DealerService`:** Optional filter combinations and admin dealer mutation endpoints (`78.9%`–`89.3%` line).
3. **`SmsNotificationProvider` / `WhatsAppNotificationProvider` / `ProdEmailService`:** Real external provider HTTP calls remain mocked via `HttpServer`/`JavaMailSender` in Maven (`90.5%` line / `64.1%` branch on `notification.providers`); live provider credentials are blocked under the production freeze.
