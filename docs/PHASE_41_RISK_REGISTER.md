# PHASE 41 — RISK REGISTER

| Risk ID | Severity | Description | Disposition |
|---|---|---|---|
| **R41-01** | **HIGH** | Veloce Urban price mismatch (`₹1,14,900` vs `₹1,19,900`). | Guarded by `authoritative-catalog.ts`; **BLOCKED** pending owner price confirmation. |
| **R41-02** | **HIGH** | External providers (Payment gateway, live Resend, DLT SMS/WhatsApp) unconfigured locally. | Disabled/fail-closed per freeze; local SMTP sink verified. |
| **R41-03** | **MEDIUM** | Stacked PR #2 (`V10`–`V13`) needs retargeting to `main` after PR #1 + PR #3 merge. | Sequential merge plan documented; `V1`–`V13` compatibility verified. |
| **R41-04** | **LOW** | Dedicated `axe-core` CLI & Lighthouse CDN audits not run locally. | Documented as local verification limitation. |
