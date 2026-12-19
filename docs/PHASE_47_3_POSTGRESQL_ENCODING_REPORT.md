# Phase 47.3 — PostgreSQL Encoding Verification

**Baseline:** `feat/phase47-controlled-baseline-recovery` at `06c45a1e311e342ade3a6b3744984ca7a80723d1`

**Result:** `CONDITIONALLY VERIFIED`

## Isolated test database

For the encoding, migration, repository, backend-suite, and payment-webhook checks in this report, an isolated PostgreSQL `17.8` server and disposable databases were used. The server's reported data directory was under the task-specific Windows temporary directory `heroine-ev-phase47-3-pg17-utf8-20261218`; no production or pre-existing PostgreSQL service/database was selected for those checks. The initial aggregate Node test run's separate localhost fallback is documented as an isolation incident in the final report.

For the explicit-encoding run, the database was created from `template0` with `ENCODING 'UTF8'`, `LC_COLLATE 'C'`, and `LC_CTYPE 'C'`. PostgreSQL reported:

| Setting | Observed value |
|---|---|
| Server encoding | `UTF8` |
| Client encoding | `UTF8` |
| Database collation | `C` |
| Database character classification | `C` |
| PostgreSQL version | `17.8` |

The collation and character classification are test choices; this is not evidence that production uses `C`. A separate fresh UTF8 test database on this isolated cluster ran the Phase 26 PostgreSQL reliability integration test with explicit connection variables: 1 test passed, 0 failed. It exercised concurrent reservations, OTP replay, idempotency, and outbox locking.

## Unicode and application evidence

During a populated V9-to-V13 rehearsal, synthetic V9 customer data containing Odia and Chinese text survived the migration sequence. A targeted Spring Data repository test against the upgraded PostgreSQL database then read the same values successfully: 1 test, 0 failures, 0 errors, 0 skipped. The full backend suite also passed against a separate isolated UTF8 PostgreSQL database: 36 tests, 0 failures/errors/skips.

## Production parity limitation

No authoritative production database encoding, client encoding, collation, or locale was found in repository configuration or the Phase 47.1/47.2 reports. The Phase 47.2 report records a prior local `WIN1252` test cluster, not a production setting. Therefore UTF8 behavior is verified locally, but parity with the intended production database remains **BLOCKED pending infrastructure-owner evidence**. Do not infer the production encoding from this test.

## Gate

- Isolated PostgreSQL UTF8 behavior: **VERIFIED**.
- Unicode migration and repository round-trip: **VERIFIED**.
- Production encoding/collation parity: **BLOCKED**.
- Overall encoding gate: **CONDITIONALLY VERIFIED**.
