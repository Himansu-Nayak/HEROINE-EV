# HEROINE-EV — Phase 48.0 Repository Discovery

**Inspection date:** 2026-12-18
**Verified starting branch:** `feat/phase47-controlled-baseline-recovery`
**Verified starting commit:** `06c45a1e311e342ade3a6b3744984ca7a80723d1`
**Tree:** `e24c7b72c8a12c77237f2f38bce739ed6e3667ed`
**Original active ref:** `feat/heroine-pr1-security-functional-remediation` at `88c8f108942901cf2eb48d28170a682ece0746a2`

## Recovery checkpoint before Phase 48 branch creation

The checkout is the expected Phase 47 recovery branch and exact commit. The RC branch resolves to the same commit. The Phase 48 target branch did not exist at inspection. The only tracked change is `tests/e2e_routes.mjs`, containing the prior Windows smoke-server cleanup adjustment. There are existing untracked Phase 47 reports, including five Phase 47.3.1 incident reports. All are preserved; none are staged or overwritten. `git diff --check` produced no whitespace errors. No branch operation has been performed yet at the time of this checkpoint.

The working directory is `C:/Users/himan/OneDrive/Desktop/Heroine-Ev`. Root `AGENTS.md` requires version-matched Next.js 16 documentation under `node_modules/next/dist/docs/` before writing Next.js code. No frontend source code is changed in Phase 48.0.

## Technology found

- Frontend dependencies declare Next.js `^16.0.0`, React/React DOM `^19.0.0`, TypeScript, Tailwind CSS 4, Zod, `pg`, and Playwright in `package.json`; `package-lock.json` is present. The installed exact Next version was not needed for this documentation-only phase.
- Backend is a Maven Spring Boot 3.4.3 application, Java 21, Spring Web, Validation, Data JPA, Security, Actuator, Flyway Core plus PostgreSQL module, PostgreSQL JDBC driver, and H2 for tests (`backend/pom.xml`).
- Backend package structure is a modular monolith under `com.heroine.ev`: `admin`, `common`, `crm`, `customer`, `dealer`, `identity`, `notification`, `reservation`, `testride`, and `vehicle`.
- Flyway migrations V1 through V13 are present under `backend/src/main/resources/db/migration/`.

## Existing workflows inspected

Frontend routes include public catalogue/model pages, comparison/configuration, test-ride pages, account registration/login/recovery/settings/bookings/garage/service/documents, admin dashboard, dealers, leads, test rides, reservations, notifications, service, reports, and settings. Next.js API routes include reservation, test ride, service booking, warranty claim, account OTP, commerce pricing/payment initiation/payment webhook, notification webhook, and operational support routes.

Backend controllers expose existing vehicle and dealer read APIs; customer account/profile/preferences; authentication/session operations; inquiry/CRM; test rides; reservations; and admin operations for dashboards, staff, leads, test rides, reservations, dealers, notification operations, and audit logs. The existing modules and contracts should be extended instead of duplicated.

Persistence already includes catalogue (`vehicles`, variants, specifications), dealers, CRM leads and notes, customers/addresses, reservations, test rides, users/roles/permissions, audit logs, notification events/outbox, commerce orders/payments, operations inventory/service, and transaction-integrity records. The detailed inventory is in the reuse matrix and database model report.

## Business-data and unresolved baseline constraints

- Veloce Urban base price differs: backend V3 seed is ₹1,14,900; frontend catalogue/detail presentation is ₹1,19,900. No owner-confirmed price was found. Neither value is changed or selected as authoritative here.
- Phase 47.3.1 reports a possible impact from a test reaching `127.0.0.1:5432/HEROINE-EV_TEST` and issuing unscoped table-wide deletes. It remains `POSSIBLE IMPACT — INSUFFICIENT EVIDENCE` and `BLOCKED`. This task did not reconnect, inspect that database, run SQL, or run tests.
- Payment initiation is fail-closed when gateway configuration is absent or pricing is incomplete. The existing payment webhook verifies signatures and records webhook event idempotency; the Phase 47.3 report says settlement/order updates remain unimplemented/unverified. Do not infer finance readiness.
- No supported live BMS, GPS, telemetry, or charging-network integration was established by this source inspection. Operational values must remain unavailable until a verified source exists.
- Application YAML was inspected for configuration key names only; secret values were not printed or read into the report.

## Phase 48.0 conclusion

The recovered source is a usable **documentation and design baseline**, but is not yet a safe verified implementation/test baseline for schema-changing inventory work. The incident remains unresolved and the prior unsafe test fallback demonstrates that a test command cannot be assumed isolated merely from its profile name. Complete the report set, create the requested isolated development branch only after this checkpoint, and hold Phase 48.1 schema/application changes until a newly created test environment and test command identity are demonstrably fail-closed. This is a conservative gate, not an assertion that the recovery branch itself contains the affected database.
