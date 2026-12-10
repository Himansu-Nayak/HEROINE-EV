# PHASE 42 — RISK REGISTER

| Risk ID | Severity | Description | Disposition |
|---|---|---|---|
| **R42-01** | **HIGH** | Veloce Urban pricing mismatch (`₹1,14,900` vs `₹1,19,900`). | Guarded by `authoritative-catalog.ts`; **BLOCKED** pending owner price confirmation. |
| **R42-02** | **HIGH** | External providers (Payment gateway, live Resend, Indian DLT SMS/WhatsApp) unconfigured locally. | Fail-closed; local SMTP sink & mocked HTTP providers verified; **BLOCKED** pending owner credentials. |
| **R42-03** | **MEDIUM** | Stacked PR #2 (`V10`–`V13`) needs retargeting to `main` after PR #1 + PR #3 merge. | Sequential merge plan documented; `V1`–`V13` compatibility verified. |
| **R42-04** | **LOW** | Dedicated `axe-core` CLI & Lighthouse CDN audits not executed locally. | Documented as local verification limitation. |
