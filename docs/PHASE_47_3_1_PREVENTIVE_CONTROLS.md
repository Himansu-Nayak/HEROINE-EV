# Phase 47.3.1 — Recommended Test Isolation Controls

**Status:** Recommendations only; no code or configuration changes made.

## Required connection safeguards

1. **No implicit database fallback.** The PostgreSQL integration test must fail when explicit test connection settings are absent. Do not substitute localhost, a standard port, a conventional username, or a database name ending in `_TEST`.
2. **Provision per-run infrastructure.** Run the test against a newly created disposable PostgreSQL instance or a uniquely created database owned by the test runner. Use an ephemeral port or isolated container/network. Do not reuse a developer's existing PostgreSQL service.
3. **Prove target identity before destructive work.** Require a run-specific database name/marker, unique run ID, expected server identity, and a marker proving this test invocation created the target. Fail before any DML if any check is missing or mismatched.
4. **Reject unsafe targets.** Fail closed if the target is a known production endpoint, an unapproved host, or a shared database. A localhost address alone is not proof of isolation because forwarding can use loopback.
5. **Use a unique run namespace.** Tag all inserted records with a unique `test_run_id` or place each run in its own schema/database. Query and cleanup only records created by that run.
6. **Remove table-wide cleanup.** Replace unconditional table-wide `DELETE` statements with scoped deletion by test-run marker, or dispose of the dedicated database created by the same run after verifying its ownership marker.
7. **Make cleanup observable and fail the test on cleanup failure.** Capture affected-row counts, assert expected scope, propagate teardown errors, and preserve the original test error while still closing resources. Do not swallow cleanup failures.
8. **Use explicit test configuration.** The test command should set a test-only connection contract and reject inherited connection strings that do not match it. Never source production environment files.
9. **Test the guard itself.** Add a negative test proving the integration suite refuses to run with no explicit isolated target and refuses a standard localhost fallback. Verify the guard fails before opening a connection.
10. **Keep transaction boundaries explicit.** Where the test needs a transaction, use it deliberately; do not assume a transaction can undo cleanup that was issued through separate pool queries.
11. **Preserve evidence.** Retain sanitized test output, target identity metadata, migration version, and cleanup row counts as CI artifacts. Do not include connection strings, credentials, customer data, or raw payloads.

## Acceptance checklist for a future implementation

- Missing isolation configuration fails before database connection.
- Every destructive operation is scoped to a run-created database, schema, or run marker.
- A database ownership marker and unique run ID are verified before cleanup.
- Teardown reports success/failure and does not convert cleanup failure into a green test.
- A disposable test instance is destroyed only by the same run that created it.
- No test targets port 5432 through a default or implicit fallback.

No safeguards in this document have been implemented in Phase 47.3.1.
