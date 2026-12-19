# Phase 47.2 — PostgreSQL Verification Report

**Status:** PostgreSQL gate VERIFIED for the isolated test environment. Production and shared PostgreSQL services were not used.

## Test environment

- PostgreSQL 17.8 binaries were already installed. A new temporary cluster was initialized under the user temp directory, on `127.0.0.1:55432`, with trust authentication limited to loopback.
- Existing PostgreSQL 17 and 18 Windows services were inspected and left untouched.
- Isolated databases: `heroine_phase472_backend_test` and `heroine_phase472_api_test`.
- Observed `server_encoding`: `WIN1252`, created using the Windows `English_India.1252` locale default. Treat encoding parity as a limitation and repeat with UTF-8 if production uses UTF-8.
- Test source and build output ran in a disposable copy under the temp directory. The repository's existing `node_modules`, `.next`, Maven output and environment files were not overwritten or copied.

## Commands and results

| Check | Command / configuration | Result |
|---|---|---|
| Flyway clean install | Spring test startup with `spring.datasource.url=jdbc:postgresql://127.0.0.1:55432/heroine_phase472_backend_test`, PostgreSQL driver explicitly selected | Flyway validated 13/13; applied V1–V13; schema version 13; Hibernate validation passed |
| Backend PostgreSQL suite | `mvn -B -Dspring.datasource.url=jdbc:postgresql://127.0.0.1:55432/heroine_phase472_backend_test -Dspring.datasource.username=<isolated-test-user> -Dspring.datasource.password= -Dspring.datasource.driver-class-name=org.postgresql.Driver test` | 36 tests, 0 failures, 0 errors, 0 skipped; BUILD SUCCESS |
| RC PostgreSQL reliability test | `node --test tests/phase26_postgres_integration.test.mjs` with `DATABASE_URL` set only to the isolated API database | 1 test passed; exercises durable OTP single-use/replay, concurrent reservation behavior, idempotency and outbox `SKIP LOCKED` |
| H2 comparison | `mvn -B test` using the repository test profile | 36 tests, 0 failures, 0 errors, 0 skipped; BUILD SUCCESS |

The PostgreSQL backend suite used Java 21.0.11, Spring Boot 3.4.3, PostgreSQL 17.8, and JDBC driver `org.postgresql:postgresql:42.7.5`. The H2 profile reported H2 2.3.232 and a Flyway support-range warning. No PostgreSQL result is inferred from H2.

## Coverage matrix

| Test area | H2 | PostgreSQL | Evidence / limitation |
|---|---|---|---|
| Backend suite | PASS 36/36 | PASS 36/36 | Full Maven test suite, separate disposable runs |
| V1–V13 migration order | PASS in current test suite | PASS 13/13 | Flyway validated checksums and applied clean schema through V13 |
| Entity/schema mapping | PASS | PASS | Hibernate `ddl-auto: validate` during suite startup |
| Reservation concurrency | H2 test evidence | PASS | Spring Phase 17 concurrent reservation test and RC PG integration test |
| OTP replay/concurrent consumption | Unit/in-memory tests | PASS | PG integration test exercises durable grants |
| Outbox row claiming | Unit/in-memory tests | PASS | PG integration test exercises `FOR UPDATE SKIP LOCKED` |
| Payment unique constraints | Schema only | Schema installed | V11 unique constraints created; no concurrent payment-attempt integration test found |
| Payment webhook replay | Unit/signature and schema evidence | NOT VERIFIED end-to-end | Webhook route is not exercised against PostgreSQL by the current suite |
| Payment-provider concurrency/settlement | NOT VERIFIED | BLOCKED | Gateway adapter intentionally returns not-configured until sandbox activation; no live or sandbox payment was run |
| Rollback of business workflows | PARTIAL | PARTIAL | Database transaction handling is present; no dedicated PostgreSQL rollback/failure-injection workflow was run in this phase |
| Existing V9 data upgrade | NOT VERIFIED | NOT VERIFIED | Clean schema only; no representative populated V9 fixture was used |

## Limitations and cleanup

- Payment state transitions, refunds and external reconciliation remain unverified; no payment credentials were read or used.
- PostgreSQL tests prove the exact test data/configuration above, not a production host, production extensions, collation, backup policy or network topology.
- The route smoke test completed all 53 HTTP route assertions and API-offline assertions, but its Windows child-process cleanup hung after printing success. The wrapper was interrupted, so the command did not return a clean exit code; details are in the regression report.
- Test-only databases, logs and the disposable source copy were confined to the temp directory and removed after verification. The temporary PostgreSQL cluster was stopped. Installed PostgreSQL services remain running in their original state.
