# PHASE 38 — GAP ANALYSIS & PRICING RECONCILIATION

| ID | Priority | Gap | Phase 38 Action | Status |
|---|---|---|---|---|
| **P38-01** | **P0** | Veloce Urban pricing mismatch (`₹1,14,900` DB V3 vs `₹1,19,900` static frontend) | Added central `src/lib/pricing/authoritative-catalog.ts` (`reconcileVehiclePricing`) + unit test `tests/phase38_pricing_and_proxy.test.mjs` flagging `PENDING_OWNER_CONFIRMATION` without silently picking a price. | **GUARD IMPLEMENTED / FINAL PRICE BLOCKED (OWNER DECISION)** |
| **P38-02** | **P1** | 8 Next.js `/api/*` routes returned `prototypeMode: true` | Replaced all 8 routes via `src/lib/api/backend-proxy.ts` forwarding to Spring Boot + PostgreSQL (`201` persisted, `503` when offline). | **PASS (VERIFIED)** |
| **P38-03** | **P2** | CI workflow needed explicit acceptance gate against silent skips | Added `.github/workflows/heroine-ci.yml` with `ci-acceptance-gate` (`if: always()`, fails on any non-`success` job). | **PASS (LOCAL WORKFLOW READY)** |
| **P38-04** | **P4/P5** | Live payment gateway, Resend live API key, and DLT SMS onboarding | Kept fail-closed/disabled per production freeze; local SMTP sink & webhook signature tests verified. | **BLOCKED (OWNER CREDENTIALS)** |
