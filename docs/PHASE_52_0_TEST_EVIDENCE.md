# HEROINE-EV — Phase 52.0 Test Evidence

**Date:** 21 December 2026
**Branch:** `feat/phase49-odisha-wide-brand-transformation`
**Environment:** Windows, Java 21.0.11, Maven 3.9.11, Node.js v25.9.0, Docker 29.6.1

## 1. Executed Checks & Results

| Check | Command | Exit | Result |
| --- | --- | ---: | --- |
| Non-Odisha city grep (`src/`) | `git grep -n -i "indiranagar\|koramangala\|..." -- src/` | 1 (no matches) | PASS — 0 matches in `src/` |
| Next.js route typegen | `npx next typegen` (after clearing stale `.next/types`, `.next/dev/types`) | 0 | PASS |
| TypeScript check | `npm run typecheck` | 0 | PASS |
| ESLint | `npm run lint` | 0 | PASS |
| Frontend & security unit tests | `node --test tests/phase49_odisha_brand.test.mjs tests/resend_email.test.mjs tests/phase17_business_client.test.mjs tests/phase18_admin_client.test.mjs tests/phase19_motion.test.mjs tests/phase24_odisha_otp.test.mjs tests/phase48_disposable_postgres_guard.test.mjs` | 0 | PASS — **36/36 passed** |
| Backend full test suite (initial) | `mvn -f backend/pom.xml test -q -Dtest="!PostgresMigrationVerificationTest"` | 1 | **39/40 passed**; 1 failure in `Phase16BusinessIntegrationTest:119` due to hardcoded past date `"2026-12-20"` |
| Backend regression fix re-run | `mvn -f backend/pom.xml test -q -Dtest=Phase16BusinessIntegrationTest` (after updating line 111 to `LocalDate.now().plusDays(1)`) | 0 | PASS — 13 Flyway migrations (`v1`–`v13`) validated & applied on H2; test passed |

## 2. Not Verified / Blocked in This Session

| Check | Reason | Status |
| --- | --- | --- |
| Live PostgreSQL integration (`PostgresMigrationVerificationTest`) | Not run in this turn (requires disposable PG target env) | NOT RUN |
| Live Resend email delivery | `.env` / `RESEND_API_KEY` not configured locally | BLOCKED |
| SMS / DLT OTP delivery | Owner DLT & provider approval pending | BLOCKED |
| Live payment gateway checkout | No authorized gateway credentials configured | BLOCKED |
| Automated browser E2E (Chrome DevTools) | `DevToolsActivePort` not found on local Chrome | BLOCKED |
| Next.js production build (`npm run build`) | Not re-run in this turn | NOT RUN |

## 3. Defects Found & Fixed During Verification

1. **Stale generated route types:** Deleting `src/app/(consumer)/dealers/indiranagar/page.tsx` left stale references in `.next/types/validator.ts` and `.next/dev/types/validator.ts`; resolved by clearing and running `npx next typegen`.
2. **Hardcoded past date in backend test:** `Phase16BusinessIntegrationTest.java:111` hardcoded `"2026-12-20"`, causing HTTP `400` on `2026-12-21`. Updated to `java.time.LocalDate.now().plusDays(1).toString()` and verified green.
