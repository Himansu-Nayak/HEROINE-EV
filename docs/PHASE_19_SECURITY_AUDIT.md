# HEROINE-EV — Phase 19 Security Audit

**Date:** 2026-12-01

1. **Secrets Isolation:** All provider keys (`spring.mail.*`, `app.notifications.whatsapp.*`, `app.notifications.sms.*`, `app.notifications.webhook-secret`) are injected strictly via environment/Spring configuration properties and never appear in frontend bundles, Git, or logs.
2. **Admin Authorization:** `/api/v1/admin/notifications/metrics` and `/api/v1/admin/notifications/paged` require `ADMIN_AUDIT_READ`; `/retry` requires `ROLE_ADMIN` + `ADMIN_AUDIT_READ`. Verified `CUSTOMER` receives `403 Forbidden` in `Phase19NotificationAndAutomationTest`.
3. **Customer Preferences Isolation:** `/api/v1/account/preferences` requires `CUSTOMER_PROFILE_READ` / `CUSTOMER_PROFILE_UPDATE` and scopes strictly to `principal.userId()`. `essentialTransactional` remains enforced `true`.
4. **Webhook Security:** `NotificationWebhookController` validates `X-Webhook-Signature` via constant-time HMAC-SHA256 (`MessageDigest.isEqual`), returning `401 Unauthorized` on invalid/missing signatures or unconfigured webhook secrets, and handles duplicate callbacks idempotently.
5. **PII & Internal Data Protection:** `NotificationTemplateService` renders only minimal reference/status fields and never exposes internal CRM notes to customers.
