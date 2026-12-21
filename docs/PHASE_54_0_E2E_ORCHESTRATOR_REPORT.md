# HEROINE-EV — Phase 54.0 E2E Orchestrator Report

**Date:** 22 December 2026
**Branch:** `feat/phase49-odisha-wide-brand-transformation`
**Baseline Commit:** `430d591`
**Command:** `npm run test:e2e:full` (`scripts/e2e/run-full-stack-acceptance.ps1`, `task-749`)
**Duration:** `1m21s` | **Exit Code:** **`0`**

## One-Command Execution Verified
1. Rebuilt executable Spring Boot JAR (`mvn -f backend/pom.xml -DskipTests package -q`).
2. Booted native disposable **PostgreSQL 17.8** (`127.0.0.1:52085`, `UTF8`, `scram-sha-256`, ephemeral password).
3. Started real **Spring Boot JAR** (`127.0.0.1:52086`, Flyway `V1–V13`, `/actuator/health` `200`).
4. Registered & promoted ephemeral E2E admin account.
5. Started real **Next.js 16.4.6 `next start`** (`127.0.0.1:52087`, `runtime-env.ts` enabled).
6. Executed **Playwright + full-stack lifecycle** (`tests/e2e/full-stack-acceptance.mjs`) — **11/11 checks PASS**.
7. Executed **independent `psql` assertions** against PG 17.8: `vehicle=1 (122500 INR), inventory=9|2 movements, revoked_sessions=1`.
8. Cleanly stopped all processes & deleted temp run directory.

## Real Production Bug Caught & Fixed
Running against real PostgreSQL 17.8 caught HTTP `500` on `GET /api/v1/admin/dealers` caused by untyped `null` params in `LOWER(:city)` / `LOWER(:q)` (`ERROR: function lower(bytea) does not exist` — masked by H2). Fixed in both `DealerRepository.java` and `TestRideRepository.java` using `CAST(:param AS string)`.
