# HEROINE-EV — Phase 21: Forensic Commerce Audit

**Branch:** `feat/heroine-commerce-payment-lifecycle`  
**Base Commit:** `d9c9006c9a1ed69aafe575d9cd388c94537e3a2b`

## 1. Existing Reservation & Commerce State
- **Next.js `/api/reservations`:** Validates request body via `reservationSchema` and revalidates vehicle/finish/accessory configuration via `buildConfigurationSummary()`. Returns `status: "PROTOTYPE_HELD"` with notice: *"Allocation hold recorded (non-payment HELD). Payment gateway integration is not active."*
- **Spring Boot `ReservationService` (`backend/`):** Persists `reservations` rows (`V7__create_test_rides_and_reservations.sql`) in `status = "HELD"` with `72h` expiry (`ReservationExpiryScheduler`), queues `RESERVATION_HELD` notification, and records an `AuditLog`.
- **Why Reservations Remain `HELD`:** No order entity (`vehicle_orders`), payment attempt (`payment_attempts`), payment verification, webhook processor, or gateway credentials exist yet.
- **Payment Gateway Environment Check:** `RAZORPAY_KEY_ID=false`, `RAZORPAY_KEY_SECRET=false`, `RAZORPAY_WEBHOOK_SECRET=false`, `CASHFREE_APP_ID=false`, `CASHFREE_SECRET_KEY=false`, `PHONEPE_MERCHANT_ID=false`, `PHONEPE_SALT_KEY=false`.
- **Database Schema:** `V1`–`V10` Flyway migrations exist; `V11` will introduce the commerce, order, payment, webhook, reconciliation, and refund schema.
