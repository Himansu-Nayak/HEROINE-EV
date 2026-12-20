# HEROINE-EV

HEROINE-EV is a hyper-electric mobility platform with a Next.js 16 / React 19 frontend and a Java 21 / Spring Boot 3.4 modular-monolith backend backed by PostgreSQL 17 and Flyway migrations.

## Repository layout

- `src/app` — Next.js App Router pages, admin console, and API route handlers.
- `src/lib` — domain logic: OTP/email, commerce pricing and settlement, idempotency, durable workflows, config, security headers, and API clients.
- `backend/src/main` — Spring Boot backend, security/RBAC, commerce core, and Flyway migrations `V1`–`V13` under `backend/src/main/resources/db/migration`.
- `backend/src/test` — unit, security/regression, and guard-protected PostgreSQL migration verification tests.
- `tests` — Node.js integration/regression suites, source-level security checks, and the production-route smoke test.
- `scripts/test` — disposable PostgreSQL 17 cluster runners for Windows PowerShell and POSIX bash.
- `docs` — phase audit, verification, decision, and incident reports.

## Prerequisites

- Node.js 22.x (`.nvmrc` is provided; `package.json` declares the matching engine).
- Java 21 and Maven 3.9+.
- PostgreSQL 17 server binaries only for disposable database verification (`C:\Program Files\PostgreSQL\17\bin` on Windows, `/usr/lib/postgresql/17/bin` on Linux, or set `PG_BIN` for the bash runner).

## Configuration

Copy `.env.example` and provide deployment-specific values. Never commit `.env` files or real secrets. `.gitignore` denies `.env*` except `.env.example`.

Production startup fails closed when required configuration is missing or malformed:

- Next.js validates runtime variables during server startup (`src/instrumentation.ts` → `src/lib/config/runtime-env.ts`). Validation is skipped only during `next build` static compilation.
- Spring Boot validates production configuration via `ProductionConfigGuard` when the `prod` profile is active.
- Payment gateway integration remains fail closed (`GATEWAY_NOT_CONFIGURED`) until provider credentials and owner approvals exist.

Expected environment families are documented directly in `.env.example`: database, OTP/email, site/API URLs, CORS/proxy trust, and optional payment providers. Error messages name variables and constraints without logging secret values.

## Development and verification

```bash
npm ci
npm run typecheck
npm run lint
npm run build
```

Run the default Node test suite:

```bash
node --test tests/*.test.mjs   # excluding tests/phase26_postgres_integration.test.mjs unless run via the disposable runner
```

Run the production-route smoke test against a built app:

```bash
node tests/e2e_routes.mjs
```

Run default backend tests (H2/unit/security; guard-protected PostgreSQL verification is excluded by tag):

```bash
cd backend
mvn test -q
```

Run the full disposable PostgreSQL 17 verification (creates and removes a run-owned cluster on a random loopback port, then runs the guard, backend migration verification, and Phase 26 PostgreSQL integration tests):

```bash
npm run test:postgres
# POSIX:
bash scripts/test/run-disposable-postgres.sh
```

The PostgreSQL tests require `HEROINE_TEST_MODE=disposable-postgres` plus run-scoped guard variables. They refuse to run against any database not created for the current disposable run.

Supply-chain and hygiene checks:

```bash
npm audit --omit=dev --audit-level=high
git diff --check
```

## Security and production status

- Security headers are generated in `src/lib/security/security-headers.ts` and applied in `next.config.ts`; HSTS is emitted only when explicitly enabled for a verified HTTPS non-loopback deployment.
- Admin route handlers require the exact `HEROINE_SESSION` cookie and verify the account status and role through the backend `/auth/me` endpoint.
- OTP verification grants are single-use, purpose-bound, operation-bound, and consumed before persistence on reservation/test-ride routes.
- Payment webhook settlement is implemented for verified events with PostgreSQL transactions and explicit reconciliation outcomes; live gateway creation remains disabled pending credentials.
- Unresolved pricing and provider decisions are tracked in `docs/PHASE_48_1_OWNER_DECISIONS.md`.

Phase 48.1 production readiness is **conditionally verified** across the implemented hardening scope. See the Phase 48.1 reports in `docs/` for exact evidence and unresolved owner decisions.
