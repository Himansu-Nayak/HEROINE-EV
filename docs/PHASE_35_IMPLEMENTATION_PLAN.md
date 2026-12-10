# PHASE 35 — IMPLEMENTATION & INTEGRATION PLAN

1. **Completed Locally on `feat/heroine-pr1-security-functional-remediation` (`f004f8b`):**
   - Security & functional remediations from PR #1 review (`Phase36SecurityRegressionTest`, `AuthService`, `AdminController`, `ProdEmailService`, `verify-email` / `reset-password` URL token scrubbing).
   - Full-stack Playwright + Spring Boot + PostgreSQL 17 + SMTP sink E2E harness (`tests/phase37_fullstack_e2e.mjs`).
   - Combined `V1`–`V13` PostgreSQL 17 migration compatibility verification.
2. **Pending Owner-Authorized Merge Sequence:**
   - **Step 1:** Review & merge PR #1 (incorporating `feat/heroine-pr1-security-functional-remediation`).
   - **Step 2:** Reconcile & merge PR #3 (`chore/heroine-ci-bootstrap`).
   - **Step 3:** Retarget PR #2 (`feat/heroine-transaction-integrity-reliability`) to `main`, run full CI (including PostgreSQL 17 `V1`–`V13`), and merge upon approval.
   - **Step 4:** Reconcile Veloce Urban pricing (`₹1,14,900` vs `₹1,19,900`) and configure live Resend/payment/DLT credentials before production deployment.
