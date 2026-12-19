# Phase 47.3.1 — Evidence and Impact Matrix

**Affected target reported by test source:** `127.0.0.1:5432` / `HEROINE-EV_TEST`
**Database access during this investigation:** None
**Impact classification:** **POSSIBLE IMPACT — INSUFFICIENT EVIDENCE**

## Table-level operations

The test calls the eight `DELETE` statements below sequentially in `cleanupPgTestData()` (`tests/phase26_postgres_integration.test.mjs:66-75`) before the test body and again in its `after` hook. It does not retain `rowCount` values. Initial setup cleanup is considered executed without error because the retained aggregate test result passed; the end-hook result is unknown because errors are caught and suppressed.

| Table | Test operation besides cleanup | Setup `DELETE` | Transaction / rollback evidence | Existing-row impact |
|---|---|---|---|---|
| `otp_verification_grants` | Issues and consumes a synthetic reservation-purpose OTP grant (`:87-121`). | Completed without error according to the passing test; no affected-row count. | Cleanup is a standalone `Pool.query`; no rollback of earlier deletes. | Unknown whether existing rows were present or deleted. Test-created grant state may remain if teardown failed. |
| `api_idempotency_records` | Acquires, completes, and replays a synthetic reservation idempotency record (`:164-186`). | Completed without error according to the passing test; no affected-row count. | No cleanup transaction or rollback evidence. | Unknown whether existing rows were present or deleted. Test-created record may remain if teardown failed. |
| `api_reservation_holds` | Races two synthetic holds; the test asserts exactly one hold (`:123-151`). | Completed without error according to the passing test; no affected-row count. | No cleanup transaction or rollback evidence. | Existing rows unknown. One test-created hold is established during the test; final removal is unknown. |
| `api_test_ride_bookings` | No create/read operation for this table appears in this test body. | Completed without error according to the passing test; no affected-row count. | No cleanup transaction or rollback evidence. | Existing rows unknown; this table could still have been cleared by setup. |
| `api_service_tickets` | No create/read operation for this table appears in this test body. | Completed without error according to the passing test; no affected-row count. | No cleanup transaction or rollback evidence. | Existing rows unknown; this table could still have been cleared by setup. |
| `workflow_audit_history` | The test asserts one synthetic audit row after reservation creation (`:152-153`). | Completed without error according to the passing test; no affected-row count. | No cleanup transaction or rollback evidence. | Existing rows unknown. A test-created audit row is established; final removal is unknown. |
| `notification_outbox` | The test asserts one synthetic outbox row and runs two competing workers (`:154-162`). | Completed without error according to the passing test; no affected-row count. | No cleanup transaction or rollback evidence. | Existing rows unknown. Test-created outbox state is established; final removal is unknown. |
| `email_idempotency_records` | Outbox delivery calls the email service, which can persist email events; this test does not assert a row count for this table. | Completed without error according to the passing test; no affected-row count. | No cleanup transaction or rollback evidence. | Existing rows unknown. Test-created email idempotency rows are possible; exact writes and final state are unknown. |

## Execution and transaction findings

- The initial test body cannot pass if an awaited setup `DELETE` rejects. Thus the eight setup calls completed without throwing, conditional on the retained 66/66 aggregate result accurately including this test.
- Each successful cleanup statement commits independently under PostgreSQL autocommit. There is no test-level `BEGIN`/`COMMIT` around the cleanup sequence and no evidence of a rollback restoring deleted rows.
- A failure during one statement would roll back that statement itself; previously successful statements would remain committed and later statements would not run.
- The after-hook calls cleanup again but catches and suppresses any cleanup exception. The aggregate pass does not establish that all teardown statements executed successfully.
- The test does not log row counts or capture before/after counts. No evidence establishes how many existing records, if any, were affected.

## Other evidence

| Evidence source | Observation | Limitation |
|---|---|---|
| Test source | Contains target defaults and exact cleanup SQL. | Shows intent/operations, not table contents. |
| Prior Phase 47.3 summary | Records 66 aggregate tests passing; later isolated rerun recorded 65 unit tests plus one isolated PostgreSQL test passing. | Does not contain raw database session data or row counts. |
| PostgreSQL 17 incident-date standard log | One log file (979 bytes) reviewed; zero lines named `HEROINE-EV_TEST`. | Does not prove no connection; log prefix/statement logging or destination may omit the target. |
| PostgreSQL 18 incident-date standard log | One empty log file; no target database lines. | No evidence about the connection target. |
| PowerShell history | Available; no matching Node/test command entries. | Tool-invoked commands were not recorded there. |
| Separate Phase 47.3 isolated-cluster log | No `HEROINE-EV_TEST` match. | It belongs to port 55432 test infrastructure, not the reported port 5432 target. |
| Original aggregate Node log/source copy | Removed during prior temporary cleanup before the incident was recognized. | Original per-test output and process details are unavailable. |
| Existing backups/snapshots metadata | Not available in the repository or captured reports. | No backup comparison or restoration conclusion can be made. |

## Impact conclusion

**POSSIBLE IMPACT — INSUFFICIENT EVIDENCE.** The destructive setup statements completed, but the pre-test row counts are unknown. Whether the endpoint was a local database or a forwarded connection is unresolved. Do not classify this as “no impact” or as confirmed existing-data loss.
