# HEROINE-EV — Phase 19 Reservation Automation Report

**Date:** 2026-12-01

## 1. Automatic Hold Expiry

- **Scheduler:** `ReservationExpiryScheduler.expireOverdueHolds()` runs on `@Scheduled(fixedDelayString = "${app.reservations.expiry-interval-ms:60000}")`.
- **Concurrency & Locking:** `ReservationService.expireOverdueHolds(null)` queries overdue `HELD` reservations (`holdExpiresAt < now`) using `@Lock(LockModeType.PESSIMISTIC_WRITE)` (`findAllByStatusAndHoldExpiresAtBeforeForUpdate`).
- **Safety Guarantees:**
  - Only `HELD` reservations with non-null `holdExpiresAt < now` transition to `EXPIRED`.
  - `CONFIRMED` reservations are never expired automatically.
  - Queues `RESERVATION_EXPIRED` notification with idempotency key `RES_EXPIRED:<reservationCode>` and writes an `AuditLog` entry (`RESERVATION_HOLD_EXPIRED`).
- **Verification:** `Phase19NotificationAndAutomationTest.webhookAuthAndAutomaticReservationExpiryWorkSafely` verified overdue `HELD` transitions to `EXPIRED` + `RESERVATION_EXPIRED` event created, while overdue `CONFIRMED` remains `CONFIRMED`.
