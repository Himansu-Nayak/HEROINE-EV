# HEROINE-EV — Final CI & Test Evidence

**Date:** 22 December 2026
**Verified Commit:** `6526588159d05eeb973fffeefbaf98ad0dc48160`

## Live GitHub Actions CI (`50893549959`)
URL: `https://github.com/Himansu-Nayak/HEROINE-EV/actions/runs/50893549959`

| Job | Status | Conclusion |
| --- | --- | --- |
| `Frontend CI` | `completed` | **`success`** |
| `Backend CI (Java 21)` | `completed` | **`success`** |
| `PostgreSQL 17 Migration & Integration` | `completed` | **`success`** |
| `Security & Supply-Chain Hygiene` | `completed` | **`success`** |
| `CI Acceptance Gate` | `completed` | **`success`** |

## Local Full-Stack Evidence (Baseline `2b0d9d4`)
- `npm run test:e2e:full`: **exit `0` (`1m21s`)** — native PG `17.8`, Spring Boot JAR (`V1`–`V13`), Next.js `16.4.6` `next start` (`runtime-env.ts` enabled), Playwright `11/11` checks (Desktop/Tablet/Mobile), independent `psql` assertions (`vehicle=1 (122500 INR), inventory=9|2 movements, revoked_sessions=1`).
- Caught & fixed real PostgreSQL `LOWER(bytea)` HTTP `500` bug in `DealerRepository.java` and `TestRideRepository.java`.
- Fixed CI shared-JVM `429` collisions in `6526588` by isolating MockMvc client IPs per test suite without weakening `RateLimiterService`.
