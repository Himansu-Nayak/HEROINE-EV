# HEROINE-EV — Phase 19 Initial Audit
## Existing Notification Outbox, Providers & Automation Inventory

**Date:** 2026-12-01  
**Scope:** Backend `notification/`, `crm/`, `testride/`, `reservation/`, `customer/`, `admin/`, `application.yml`, `pom.xml`, and Frontend `/admin/notifications` & `/account/settings`.

---

## 1. Current Event Inventory

`NotificationEventService.queue(...)` currently writes `notification_events` with `status = 'PENDING'` for:
1. `INQUIRY_RECEIVED` (`CrmService.submitInquiry`)
2. `TEST_RIDE_BOOKED` (`TestRideService.createBooking`)
3. `TEST_RIDE_STATUS_UPDATED` (`TestRideService.updateStatus`)
4. `RESERVATION_HELD` (`ReservationService.createReservation`)
5. `RESERVATION_STATUS_UPDATED` (`ReservationService.updateStatus`)

---

## 2. Gap Analysis (Audit Findings)

| Question | Current State | Gap / Phase 19 Action |
| --- | --- | --- |
| Which events remain `PENDING`? | All `notification_events` rows remain `PENDING`. | Implement `NotificationWorker` + `NotificationDispatcher` with transactional claiming. |
| Do processing workers exist? | No (`@EnableScheduling` is not enabled). | Enable `@EnableScheduling` and add `NotificationWorker` + `ReservationExpiryScheduler`. |
| Are retries implemented? | Manual admin retry only (`POST /api/v1/admin/notifications/{id}/retry`). | Add automatic exponential backoff (`next_retry_at`), `max_attempts`, and `DEAD_LETTER` / `FAILED` classification. |
| Do delivery providers exist? | Only `DevEmailService` / `ProdEmailService` for auth emails; no `spring-boot-starter-mail`, WhatsApp, or SMS adapters. | Implement `NotificationProvider` interface + `EmailNotificationProvider`, `WhatsAppNotificationProvider`, `SmsNotificationProvider` returning explicit `NOT_CONFIGURED` when env credentials are absent. |
| Is delivery status verified? | No provider dispatch or webhook verification exists. | Track `provider_message_id`, `delivered_at`, and webhook signature verification. |
| Do events have idempotency protection? | No `idempotency_key` column or unique constraint exists. | Add `idempotency_key` unique constraint in Flyway `V9` + `claimed_at`/`claimed_by` locking. |
| Is reservation expiry automatic? | Manual endpoint `expire-overdue` only. | Add scheduled `ReservationExpiryScheduler` with pessimistic locking and `RESERVATION_EXPIRED` notification events. |
| Do customer communication preferences exist? | None in `customers` or `/account/settings`. | Add `customer_communication_preferences` table in `V9`, `/api/v1/account/preferences`, and UI controls in `/account/settings`. |
