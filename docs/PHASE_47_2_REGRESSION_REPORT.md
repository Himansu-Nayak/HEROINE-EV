# Phase 47.2 — Regression Report

**Candidate:** Phase 46 RC at `06c45a1e311e342ade3a6b3744984ca7a80723d1`.
**Scope:** Disposable test copy; no application source changed.

## Results

| Area | Command | Result |
|---|---|---|
| TypeScript | `npm run typecheck` | Exit 0 |
| ESLint | `npm run lint` | Exit 0; one warning in generated `backend/target/site/jacoco/.../prettify.js` (`notWs` unused). No lint errors. |
| Frontend Node tests | `node --test <16 tests/*.test.mjs, excluding phase26_postgres_integration.test.mjs>` | 65 passed, 0 failed |
| PostgreSQL reliability test | `node --test tests/phase26_postgres_integration.test.mjs` | 1 passed, 0 failed on PostgreSQL 17.8 |
| Frontend production build | `npm run build` | Exit 0; Next compiled successfully |
| Route/API smoke | `node tests/e2e_routes.mjs` | Log confirms 53 routes returned HTTP 200 and security headers; backend-offline validation returned expected 503s. Windows process cleanup hung after assertions; wrapper interrupted and exit status was 1. Treat assertions as passed, harness completion as not clean. |
| Backend on PostgreSQL | Maven test with isolated PG URL and `org.postgresql.Driver` | 36 passed, 0 failures/errors/skips |
| Backend on H2 | `mvn -B test` | 36 passed, 0 failures/errors/skips; H2/Flyway compatibility warning recorded |
| Migration sequence | Flyway in fresh PostgreSQL DB | 13 validated and applied; current version V13 |
| Git whitespace | `git diff --check` | Pass before report creation; final rerun recorded in final report |

All frontend and Maven commands ran in a disposable copy under the temp directory. Local Node was v25.9.0 (the inspected CI workflow selects Node 22); Node 22 was not available for a local rerun. An initial PostgreSQL test invocation failed before test execution because the original checkout's `node_modules` did not include `pg`/`@types/pg`; the rerun used an offline dependency installation in the temporary copy. An initial Spring PostgreSQL attempt selected the H2 driver with a PostgreSQL URL; the corrected run explicitly selected the PostgreSQL driver and passed.

## Compared to Phase 0 evidence

Phase 0 recorded 16 frontend tests, TypeScript pass, ESLint exit 0, and 36 backend H2 tests passed on the active branch. On the RC tree, the current reruns cover 65 frontend tests, TypeScript, lint, build, H2 36/36 and PostgreSQL 36/36. This is broader verification, but not every CI job was executed: npm audit, full GitHub Actions, interactive browser/Playwright QA and external sandbox integrations were not run.

## Regression findings and gates

- No test assertion failure remained after the corrected test configuration.
- The route smoke harness's cleanup hang is an automation limitation; it does not change the printed route assertion results, but the command did not exit cleanly.
- The local PostgreSQL cluster used `WIN1252` encoding; repeat against UTF-8 if that matches the intended deployment database.
- No real/sandbox payment, email provider, SMS/WhatsApp, hardware, or production integration was contacted.
- Veloce Urban pricing remains inconsistent and unapproved. Existing test evidence does not approve either price.
- Payment initiation remains fail-closed; end-to-end payment/settlement/refund is not a passing customer workflow.
