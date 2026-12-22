# PHASE 43 — RISK REGISTER

| Risk ID | Severity | Description | Disposition |
|---|---|---|---|
| **R43-01** | **HIGH** | Veloce Urban base price discrepancy (`₹1,14,900` vs `₹1,19,900`). | Guarded by `authoritative-catalog.ts`; **BLOCKED** pending owner decision. |
| **R43-02** | **HIGH** | External providers (Payment gateway, live Resend, Indian DLT SMS/WhatsApp) unconfigured. | Fail-closed; local SMTP sink & mocked providers verified; **BLOCKED** pending owner credentials. |
| **R43-03** | **MEDIUM** | PR #2 merge after `7267dfb` has 9 predictable file conflicts (CI workflow + 8 `/api/*` routes). | Documented exact conflict list & resolution in `PHASE_43_LOCAL_MERGE_SIMULATION.md`. |
| **R43-04** | **LOW** | Docker Desktop daemon offline locally; `axe-core` CLI & Lighthouse CDN not executed. | Documented transparently as local environment limitations. |
