# HEROINE-EV — Phase 19 Notification Architecture

**Date:** 2026-12-01

## 1. Transactional Outbox Flow

1. Business operation (`CrmService`, `TestRideService`, `ReservationService`) persists domain entity and calls `NotificationEventService.queueWithIdempotency(...)` in the same `@Transactional` boundary (`PENDING`).
2. `NotificationWorker` polls every 15s (`app.notifications.worker-delay-ms`), calls `NotificationDispatcher.recoverAndClaimBatch(...)` which recovers stale `PROCESSING` leases (>5 minutes) and atomically claims due events (`UPDATE ... WHERE id = :id AND status IN ('PENDING', 'FAILED')`).
3. `NotificationDispatcher.dispatchClaimed(eventId)` renders the safe template (`NotificationTemplateService`) and invokes the matching `NotificationProvider` (`EMAIL`, `WHATSAPP`, `SMS`).
4. Outcome handling:
   - `DELIVERED` → sets `status = 'DELIVERED'`, `providerMessageId`, `deliveredAt`.
   - `NOT_CONFIGURED` → sets `status = 'NOT_CONFIGURED'` (never fakes delivery).
   - `FAILED_RETRYABLE` → exponential backoff (`30s * 2^(attempt-1)`) until `maxAttempts`, then `DEAD_LETTER`.
   - `FAILED_PERMANENT` → `DEAD_LETTER`.
5. `NotificationWebhookController` (`POST /api/v1/webhooks/notifications/{provider}`) verifies HMAC-SHA256 `X-Webhook-Signature` and updates delivery status idempotently.
