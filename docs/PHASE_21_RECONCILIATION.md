# HEROINE-EV — Phase 21: Payment Reconciliation

- **Engine (`src/lib/commerce/reconciliation.ts`):**
  - `reconcileOrderPayments()` compares expected order INR amount/currency against payment records and verified webhook counts.
  - Detects: `DUPLICATE_PAYMENT`, `AMOUNT_MISMATCH`, `CURRENCY_MISMATCH`, `MISSING_WEBHOOK`, `REFUND_MISMATCH`.
  - Never auto-marks ambiguous payments as `SUCCESS` (`requiresManualReview: true`).
- **Database Support:** `payment_reconciliation_records` table in `V11__phase21_commerce_orders_payments.sql`.
- **Automated Verification:** Covered in `tests/phase21_commerce.test.mjs` (`5/5` passed).
