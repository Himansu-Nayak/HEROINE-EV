# HEROINE-EV — Phase 19: SMTP & Notification Readiness

- **Implementation Inspected:** `ProdEmailService.java` (`@Profile("!dev & !test")`), `EmailNotificationProvider.java`, `NotificationDispatcher.java`.
- **Current Status:** **SMTP NOT CONFIGURED** (`spring.mail.host` and `app.notifications.email.from` absent in `/opt/heroine-ev/shared/backend.env`).
- **Fallback & Logging Behaviour:** `ProdEmailService` logs `WARN Transactional email disabled (SMTP unconfigured): type=<VERIFY_EMAIL|PASSWORD_RESET>` (zero customer PII/tokens logged) and returns gracefully without crashing; `EmailNotificationProvider` marks outbox events as `NOT_CONFIGURED` / skipped without pretending delivery.
- **Customer & Admin Notifications:** Outbox events (`INQUIRY_RECEIVED`, `TEST_RIDE_BOOKED`, `RESERVATION_HELD`) persist in `notification_events` and are visible in `/admin/notifications`, but live email dispatch requires SMTP credentials.
- **Minimum Production Config Required:** `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `SPRING_MAIL_PROPERTIES_MAIL_SMTP_AUTH=true`, `SPRING_MAIL_PROPERTIES_MAIL_SMTP_STARTTLS_ENABLE=true`, `APP_NOTIFICATIONS_EMAIL_FROM`.
