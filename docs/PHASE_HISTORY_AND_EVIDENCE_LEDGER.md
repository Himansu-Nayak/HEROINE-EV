# PHASE HISTORY & EVIDENCE LEDGER

**Branch:** `feat/heroine-pr1-security-functional-remediation`  
**Latest Verified Baseline Before Phase 40:** `51e2723639635ca1b60d354a7298d7dcf0d821c3`

## Chronological Commit & Report Provenance
| Commit SHA | Phase / Scope | Key Changes & Report Naming |
|---|---|---|
| `e6c7385996d79c4f6f105331b68e5e1dc0e2f063` | PR #1 Base (`feat/heroineev-premium-experience`) | Premium website, Next.js 16 + Spring Boot foundation, `V1`–`V9`. |
| `1b2c8227a57448c389dad0d733911e6d15143d6d` | Phase 35 Remediation | Resolved PR #1 security/functional review threads (`AuthService`, `AdminController`, `ProdEmailService`, `TestRideService`, URL `?token=` scrubbing). |
| `7d2e189a3fd245c955a7da315293fb7edef2482b` | Phase 36 | Added `Phase36SecurityRegressionTest.java` and `tests/phase36_browser_e2e.mjs`. |
| `f004f8b176d4267e92b4b10f0cc5e1eacaac6628` | Phase 37 | Added `tests/phase37_fullstack_e2e.mjs` (SMTP sink + PostgreSQL 17 + Playwright) and `docs/PHASE_37_*.md` (14 reports). |
| `a4dcc804dc0a0c6626d12a414b4257f77cd4eb3d` | Phase 35 Consolidated Audit | Added 17 `docs/PHASE_35_*.md` forensic & acceptance reports + `V1`–`V13` PostgreSQL 17 check. |
| `d5545f5a9b6ad76d85354faef797f8254affae65` | Phase 38 Integration Hardening | Added `src/lib/pricing/authoritative-catalog.ts`, `src/lib/api/backend-proxy.ts` (eliminated all 8 `prototypeMode` routes), `.github/workflows/heroine-ci.yml`, and 13 `docs/PHASE_38_*.md` reports. |
| `51e2723639635ca1b60d354a7298d7dcf0d821c3` | Phase 38 Backend Forensic Audit | Added 5-way concurrent duplicate reservation test + 19 `docs/PHASE_38_*.md` backend/RBAC/audit reports. (Note: user prompt referenced Phase 39/38 interchangeably; historical filenames were preserved without rewriting history.) |
| *Phase 40 (Current)* | Phase 40 Release-Candidate Verification | Fixed `TestRideService` pessimistic locking (`findBySlugAndActiveTrueForUpdate`), added JaCoCo `0.8.12`, added semantic `<h1>` SSR fallbacks, added 5-way test-ride concurrency & BOLA/IDOR checks, and created `docs/PHASE_40_*.md`. |
