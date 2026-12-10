# PHASE 38 — REMEDIATION LOG

1. **P38-01 (Pricing Authority):** Created `src/lib/pricing/authoritative-catalog.ts` + `tests/phase38_pricing_and_proxy.test.mjs` to detect and flag `Veloce Urban` (`₹1,14,900` vs `₹1,19,900`) as `PENDING_OWNER_CONFIRMATION`.
2. **P38-02 (Prototype API Elimination):** Created `src/lib/api/backend-proxy.ts` and replaced `prototypeMode: true` across all 8 `src/app/api/*/route.ts` handlers with real Spring Boot + PostgreSQL persistence (`201`) and truthful `503` offline errors.
3. **P38-03 (CI Acceptance Gate):** Created `.github/workflows/heroine-ci.yml` with explicit `ci-acceptance-gate`.
4. **P38-04 (PostgreSQL 17 Concurrency Verification):** Added 5-way concurrent duplicate reservation test (Step 11) in `tests/phase37_fullstack_e2e.mjs` (`1x 201`, `4x 409`, `1` DB row).
