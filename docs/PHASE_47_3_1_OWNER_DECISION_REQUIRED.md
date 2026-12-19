# Phase 47.3.1 — Owner Decisions Required

**Current status:** **BLOCKED** — possible data impact remains unresolved.
**Do not reconnect to `HEROINE-EV_TEST` or attempt restoration as part of this phase.**

## 1. Determine endpoint ownership

The test selected `127.0.0.1:5432` and `HEROINE-EV_TEST`. Available evidence shows PostgreSQL 17 and 18 Windows services existed, but does not establish which endpoint accepted the historical connection or whether localhost was forwarded.

Owner/DBA should use existing service, tunnel, endpoint-management, and backup records to determine whether that port was:

- a disposable local test database;
- a shared developer/test database;
- a local forwarding endpoint; or
- another managed endpoint.

Do not access the database until its owner and approved incident procedure are established.

## 2. Preserve and compare evidence

The owner/DBA should preserve remaining PostgreSQL logs, application/test logs, backup metadata, and snapshots before retention or rotation removes them. The already-inspected standard logs did not contain the test database name; this is not a no-impact finding.

If an appropriate pre-incident backup or snapshot exists, compare it with a separately restored, isolated copy under owner authorization. Record row-level differences for the eight tables in the evidence matrix without using the potentially affected database as a test target.

## 3. Decide whether reconciliation is needed

The owner/DBA should establish whether the eight tables contained legitimate records at the test time and whether the test's after-hook removed the synthetic test rows. Only then decide whether backup restoration, selective reconciliation, or no action is appropriate. Do not restore the entire database without assessing changes made after the backup point.

No restoration or data correction is performed by this report.

## 4. Separate product decisions and gates

- **Test safety:** Approve implementation of the preventive controls in `PHASE_47_3_1_PREVENTIVE_CONTROLS.md` before another PostgreSQL integration run.
- **Production encoding:** Confirm production database encoding, client encoding, collation, and locale from authoritative infrastructure configuration.
- **Payments:** Keep collection disabled. Webhook event recording concurrency passed, but payment settlement, order updates, and settlement concurrency remain unverified.
- **Commercial price:** Veloce Urban remains unresolved: backend V3 seed ₹1,14,900; frontend ₹1,19,900. Owner confirmation is required before price changes.
- **Test harness change:** Review the existing `tests/e2e_routes.mjs` Windows cleanup correction. It is the only tracked modification; Phase 47.3.1 made no application-code changes.

## Decision record

Until the owner establishes endpoint ownership and assesses the possible table-wide cleanup, the incident and baseline remain **BLOCKED**. The isolated rerun is not evidence that the initial target was harmless. No merge, deployment, restoration, or new feature work is authorized by this report.
