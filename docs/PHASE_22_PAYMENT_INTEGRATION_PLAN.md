# HEROINE-EV — Phase 22: Payment Integration Plan

1. **Completed Safe Preparatory Work:**
   - Baseline audit & risk register.
   - Official Indian payment gateway comparison (Razorpay vs Cashfree vs PhonePe PG V2).
   - Commercial pricing approval inventory.
   - Real local PostgreSQL 17.8 validation of Flyway `V11` tables, foreign keys, unique constraints, and locks.
   - Resend transactional notification compatibility audit.
2. **Owner-Blocked Implementation Steps (Resume After Gateway Selection & Sandbox Credentials):**
   - **Phase 4–5:** Configure sandbox credentials for the chosen provider and implement live sandbox order creation in `gateway-adapter.ts`.
   - **Phase 6–8:** Connect `/reserve` checkout handoff to provider sandbox checkout, server-side signature verification, and live HTTPS webhook round-trip.
   - **Phase 11 & 14:** Execute sandbox refund test and capture live checkout screenshots.
