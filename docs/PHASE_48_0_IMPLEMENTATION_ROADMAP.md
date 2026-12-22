# HEROINE-EV — Phase 48.0 Implementation Roadmap

## Phase gates

| Phase | Scope | Entry conditions | Exit evidence |
|---|---|---|---|
| 48.0 | Repository discovery, reuse map, architecture, model, contracts, permissions, roadmap | Exact recovery ref and dirty-state protection verified | This report set reviewed; isolated development branch established; test isolation hazard acknowledged |
| 48.1 | Catalogue and physical inventory | Reconcile V12 against Java, settle permission mapping, establish newly created disposable PostgreSQL test environment that fail-closes; no use of `HEROINE-EV_TEST` | Migration and integration tests on uniquely identified disposable PostgreSQL; VIN uniqueness, transitions, concurrent allocation and audit verified |
| 48.2 | Dealer/branch network | 48.1 contracts stable; owner approves dealer approval/scope policy | Cross-dealer isolation and transfer audit tests |
| 48.3 | CRM/test rides | Consent, duplicate matching and retention decisions documented | Lead assignment, follow-up, test ride and cross-customer access checks |
| 48.4 | Booking/orders/delivery | Booking vs reservation vs order semantics and expiry policy agreed | Concurrent unit reservation; delivery checklist/ownership history verified |
| 48.5 | Payment/finance | Existing gateway and settlement implementation audit; owner sandbox approval | Signature, replay, reconciliation, refund and booking consistency tests; no live payment |
| 48.6 | Battery/telemetry foundation | Hardware/API documentation, identity/provisioning/data units and privacy approved | Provenance/freshness validation; disconnected state when no source |
| 48.7 | Charging stations | Verified station source or explicitly manual operations data | Manual/live distinction and fault workflow verified |
| 48.8 | Service/workshop/parts | Existing V12 service mapping and stock policy reconciled | Job lifecycle, technician scope, part stock transaction tests |
| 48.9 | Warranty | Owner-approved/versioned warranty rules and coverage policy | Eligibility and claim approval/rejection audit tests |
| 48.10 | Workforce integration | Existing user/staff and privacy rules documented | Assignment/approval permissions and audit tests |
| 48.11 | Analytics/reporting | Verified source-record definitions and role visibility | Reconciled aggregates, filters, export permission tests |
| 48.12 | Integrated security/release review | All earlier phases independently accepted | Full regression and release evidence; owner approval; production still separate |

## Immediate safe actions

1. Create the requested development branch from the exact verified recovery commit while preserving the dirty worktree.
2. Keep Phase 47.3.1 incident blocked; do not reconnect to its possible target.
3. Before any test command, audit scripts and Maven profiles for implicit database defaults. Existing profile naming alone is not isolation evidence.
4. Provision a newly named ephemeral PostgreSQL instance/database with an unambiguous per-run marker, verify endpoint/database identity through that newly created instance, and ensure teardown targets only owned resources. If that cannot be proven without touching an existing service, do not run tests.
5. Reconcile V12 inventory schema with Java classes; no separate parallel vehicle inventory aggregate.
6. Obtain owner price decision separately; preserve Veloce values unchanged.
7. Begin Phase 48.1 only after its database/test isolation entry gate and data-owner policy are satisfied.

## Current stop recommendation

Phase 48.0 documentation is complete after the branch is created and state rechecked. Phase 48.1 is **not started** in this turn: the test-isolation incident is unresolved, and the current checkout has no evidence in this work session establishing a safe new disposable PostgreSQL test environment. The Phase 48 prompt requires tests and migrations to prove isolation. Proceeding with schema-changing code without the ability to safely verify it would not meet that gate.
