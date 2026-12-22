# PHASE 35 — RISK REGISTER

| Risk ID | Severity | Description | Mitigation / Status |
|---|---|---|---|
| **RISK-01** | **HIGH** | Veloce Urban price discrepancy (`₹1,14,900` in `V3` vs `₹1,19,900` in `src/data/vehicles.ts`). | Flagged for owner decision before commercial launch; do not activate payments until reconciled. |
| **RISK-02** | **HIGH** | Stacked PR #2 (`feat/heroine-transaction-integrity-reliability`) targets `feat/heroineev-premium-experience` while remediations live on `feat/heroine-pr1-security-functional-remediation`. | Reconcile PR #1 with remediation commits, merge PR #1, merge PR #3, then retarget PR #2 to `main`. |
| **RISK-03** | **MEDIUM** | PR #1 Next.js `/api/*` prototype endpoints return `prototypeMode: true` if called directly instead of Spring Boot `/api/v1/*`. | `/reserve`, `/test-ride/book`, `/contact/inquiry`, and `/account/*` already route to Spring Boot; stacked PR #2/Phase 34 adds DB persistence for remaining forms. |
| **RISK-04** | **MEDIUM** | External email/SMS/payment providers not yet live-verified in staging. | Strict production freeze maintained; local SMTP sink verified real MIME dispatch & worker outbox delivery. |
