# PHASE 41 — UNCOVERED BRANCH AUDIT

## Remaining Uncovered Branches & Technical Disposition
1. **`SmsNotificationProvider` (28 missed), `WhatsAppNotificationProvider` (26 missed), `EmailNotificationProvider` (12 missed), `ProdEmailService` (16 missed):**
   - **Reason:** Live SMS/WhatsApp provider credentials are disabled under the production freeze; `ProdEmailService` is `@Profile("!dev & !test")` and is verified in live PostgreSQL 17 + local SMTP sink E2E (`tests/phase37_fullstack_e2e.mjs`) rather than H2 unit tests.
2. **`AuthService` (25 missed) & `CsrfHeaderFilter` (12 missed):**
   - Defensive null-trimming and multi-header fallback branches; core registration, verification, login, reset, revocation, and lockout paths are covered.
3. **`DealerService` (17 missed) & `AdminBusinessController` (5 missed):**
   - Admin dealer creation/update branches and optional query filters.
