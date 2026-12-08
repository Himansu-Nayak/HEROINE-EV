# HEROINE-EV — Phase 19: Payment & Reservation Readiness

- **Implementation Inspected:** `ReservationService.java`, `Reservation.java`, `ReservationExpiryScheduler.java`, `src/app/(consumer)/reserve/page.tsx`.
- **State Machine:** `HELD` (initial, `holdExpiresAt = now + 72h`) → `CONFIRMED` (studio/admin action) / `CANCELLED` / `EXPIRED` (automatic scheduler).
- **Duplicate Protection:** `existsByEmailIgnoreCaseAndVehicleIdAndColorwaySlugAndStatusIn(..., ["HELD", "CONFIRMED"])` returns `409 Conflict`.
- **Payment Gateway Status:** **NOT INTEGRATED / NOT READY.** No payment gateway SDK, webhook signature verification, or order-capture flow exists.
- **Classification:** Reservations are **held pending studio confirmation (non-payment `HELD`)**, accurately disclosed in UI (`non-payment allocation hold (HELD)`), and never represented as paid bookings.
