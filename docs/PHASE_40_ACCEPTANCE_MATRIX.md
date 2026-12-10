# PHASE 40 — ACCEPTANCE MATRIX

| Area | Status | Evidence |
|---|---|---|
| Phase history & provenance | **PASS** | `docs/PHASE_HISTORY_AND_EVIDENCE_LEDGER.md` |
| Backend compilation & Maven tests | **PASS** | `cd backend; mvn test package -q` (exit `0`) |
| Test coverage (JaCoCo measured) | **PASS** | `76.12%` instructions, `78.56%` lines, `78.54%` methods, `43.19%` branches (117 classes) |
| Database (`V1`–`V9` & `V1`–`V13`) | **PASS** | PostgreSQL 17.8 verified; temp DBs dropped |
| Reservations & Test Rides concurrency | **PASS** | 5-way concurrent race tests (`1x 201`, `4x 409`, `1` DB row each) |
| RBAC & Object ownership (BOLA/IDOR) | **PASS** | Cross-customer `0` leakage; `403` rider / `200` admin |
| Prototype API elimination & contracts | **PASS** | `0` `prototypeMode` flags; `201` online / `503` offline |
| Frontend build, typecheck, lint & E2E | **PASS** | `tsc`, `eslint` (`0` warnings), `next build` (`70`), `16/16` unit, `53/53` routes, 13-step full-stack E2E |
| Accessibility | **CONDITIONALLY VERIFIED** | SSR `<h1>` fixed, `0` missing `alt`, `prefers-reduced-motion`, 11 viewports; `axe-core` CLI not run |
| Performance (Lighthouse CDN) | **NOT VERIFIED** | Local `next start` DOM timings recorded; Lighthouse CDN not run |
| Vehicle pricing (`Veloce Urban`) | **BLOCKED** | Owner confirmation required (`₹1,14,900` vs `₹1,19,900`) |
| Payments & live Resend/SMS | **BLOCKED** | Disabled per freeze; awaits owner credentials |
| CI remote execution & deploy | **BLOCKED** | Local `.github/workflows/heroine-ci.yml` validated; push/merge/deploy frozen |
