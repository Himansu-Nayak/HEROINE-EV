# PHASE 40 — RISK REGISTER

| Risk ID | Severity | Description | Disposition |
|---|---|---|---|
| **R40-01** | **HIGH** | Veloce Urban pricing mismatch (`₹1,14,900` in `V3` vs `₹1,19,900` in `src/data/vehicles.ts`). | Guarded by `authoritative-catalog.ts`; **BLOCKED** pending owner price confirmation. |
| **R40-02** | **HIGH** | External providers (Payment gateway, Resend live API, Indian DLT SMS/WhatsApp) unconfigured locally. | Fail-closed; local SMTP sink verified; **BLOCKED** pending owner credentials. |
| **R40-03** | **MEDIUM** | Stacked PR #2 (`V10`–`V13`) needs retargeting to `main` after PR #1 + PR #3 merge. | Sequential merge plan ready; `V1`–`V13` PostgreSQL 17 compatibility verified. |
| **R40-04** | **LOW** | `RateLimiterService` is JVM-local (`ConcurrentHashMap`, bounded `10,000` buckets). | Acceptable for single-instance deployment; external store needed only when scaling horizontally. |
