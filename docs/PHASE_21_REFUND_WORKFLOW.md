# HEROINE-EV — Phase 21: Refund Workflow

- **State Machine & Eligibility (`src/lib/commerce/state-machine.ts`):**
  - Supports `REFUND_PENDING`, `PARTIALLY_REFUNDED`, `REFUNDED` transitions only from `SUCCESS` or `PARTIALLY_REFUNDED`.
  - `isRefundEligible()` rejects refunds on `FAILED`/`INITIATED` payments, non-positive amounts, or amounts exceeding `capturedAmountInr - alreadyRefundedInr`.
- **Database Schema (`V11`):** `refunds` (`uq_refunds_ref`, `requested_by_user_id`) and `refund_transactions` (`provider_refund_id`).
- **Live Gateway Refunds:** **BLOCKED** until owner selects and configures a payment gateway.
