# HEROINE-EV — Phase 22: Refund Verification

- **State Machine & Balance Rules (`tests/phase21_commerce.test.mjs`):** **VERIFIED** — `isRefundEligible()` blocks over-refunds and non-`SUCCESS` payments; `assertPaymentTransition()` enforces valid transitions.
- **PostgreSQL `refunds` & `refund_transactions` Tables:** **VERIFIED** on real `PostgreSQL 17.8`.
- **Live Sandbox Refund Execution:** **BLOCKED** — Awaits owner gateway selection and sandbox credentials.
