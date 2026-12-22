# HEROINE-EV — Phase 19 Provider Integration Report

**Date:** 2026-12-01

| Channel | Adapter Class | Env Configuration Keys | Current Classification |
| --- | --- | --- | --- |
| `EMAIL` | `EmailNotificationProvider` (`spring-boot-starter-mail` `JavaMailSender`) | `SPRING_MAIL_HOST` (`spring.mail.host`), `MAIL_USERNAME`, `MAIL_PASSWORD`, `app.notifications.email.from` | **IMPLEMENTED BUT NOT CONFIGURED** (no local SMTP credentials; returns `NOT_CONFIGURED`; tested via mock `NotificationProvider` in `Phase19NotificationAndAutomationTest`) |
| `WHATSAPP` | `WhatsAppNotificationProvider` (Meta WhatsApp Business Cloud API) | `app.notifications.whatsapp.access-token`, `app.notifications.whatsapp.phone-number-id` | **IMPLEMENTED BUT NOT CONFIGURED** (official Cloud API boundary implemented; returns `NOT_CONFIGURED` without credentials) |
| `SMS` | `SmsNotificationProvider` (HTTP SMS Gateway) | `app.notifications.sms.api-url`, `app.notifications.sms.api-key`, `app.notifications.sms.sender-id` | **IMPLEMENTED BUT NOT CONFIGURED** (phone normalization + 320-char validation implemented; returns `NOT_CONFIGURED` without credentials) |

No external messages were sent in local dev, and no provider responses were fabricated.
