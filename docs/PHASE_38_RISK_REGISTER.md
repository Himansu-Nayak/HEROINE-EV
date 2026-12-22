# PHASE 38 — RISK REGISTER

| Risk ID | Severity | Description | Control / Mitigation |
|---|---|---|---|
| **R38-01** | **HIGH** | Veloce Urban commercial price discrepancy (`₹1,14,900` vs `₹1,19,900`). | `reconcileVehiclePricing()` blocks silent drift by returning `PENDING_OWNER_CONFIRMATION`; payment activation remains disabled. |
| **R38-02** | **MEDIUM** | Stacked PR #2 (`feat/heroine-transaction-integrity-reliability`) must be retargeted to `main` after PR #1 + PR #3 merge. | Sequential merge plan documented in `PHASE_38_PR_RECONCILIATION.md`; `V1`–`V13` PostgreSQL 17 compatibility verified (`46` tables). |
| **R38-03** | **MEDIUM** | External Resend, DLT SMS, and Payment Gateway credentials remain unconfigured locally. | Strict production freeze maintained; local SMTP sink (`127.0.0.1:2525`) proved real `ProdEmailService` & `NotificationWorker` delivery. |
