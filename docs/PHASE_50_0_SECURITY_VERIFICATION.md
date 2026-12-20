# Phase 50.0 — Security Verification

- **Date:** 2026-12-20
- **Branch:** `feat/phase49-odisha-wide-brand-transformation`
- **Baseline HEAD:** `18b14a052222229d568bbf76016a3c3db51fe440` (unchanged; no commit, push, merge, VPS action, migration, or deployment performed)
- **Scope:** Re-inspection of the Phase 48.1 hardening controls and their interaction with the Phase 49.0 brand/network changes, plus executed automated, disposable-PostgreSQL, browser, header, SEO, and API fail-closed verification.
- **Verification posture:** Fail-closed controls are implemented and covered by executed tests. No production credentials, production database, or live payment settlement were used or enabled.

## 1. Executed Security Evidence

| Verification | Result | Evidence |
|---|---|---|
| `npm run test:guard` | **PASS** — 9/9 tests | Disposable PostgreSQL guard rejects missing opt-in, missing run identity, legacy/incident target, default port, non-loopback target, connection-string/libpq overrides, and missing ownership marker. |
| `npm run test:postgres` | **PASS** — guard 9/9; Maven PostgreSQL migration verification 1/1; Node PostgreSQL integration 2/2 | Run ID `p48-20261220125055-388f65048e1a4ca2ac52c9b3011e2507`; PostgreSQL 17.8 temporary loopback cluster; Flyway `V1`–`V13` applied; temporary directory removed by the runner. |
| Node regression suite (all `tests/*.test.mjs` except `phase26_postgres_integration.test.mjs`) | **PASS** — 100/100 tests, 0 failures | Includes `phase48_1_hardening.test.mjs` (13 tests), `phase48_1_payment_settlement.test.mjs` (8 tests), `phase49_odisha_brand.test.mjs` (5 tests), and the existing security/regression suites. |
| Backend Maven suite (`mvn -B test`, backend) | **PASS** — 40 tests, 0 failures, 0 errors, 0 skipped; BUILD SUCCESS | Test profile uses H2 in-memory; covers auth/session/security/CSRF/CORS regressions, production config guard, notification, and domain tests. Log: `%LOCALAPPDATA%\Temp\opencode\phase50-mvn-test.log`. |
| Production browser/header/API audit | **PASS** — 86/86 route/viewport checks; 86/86 axe checks with 0 violations | Local `next start` on `127.0.0.1:3099` using production smoke env; see `docs/PHASE_50_0_PRODUCTION_READINESS_AUDIT.md`. |
| `npm run typecheck` / `npm run lint` | **PASS** — exit 0 / exit 0 | Executed after the baseline was recorded; no source edits were made during Phase 50.0. |
| Production build (`npm run build`) | **PASS** — exit 0 | Next.js 16.4.6 (Turbopack), 82 routes/pages generated. |

## 2. Control-by-Control Verification

### 2.1 Production runtime environment and secret hygiene

- **Implementation:** `src/lib/config/runtime-env.ts`, invoked at server startup by `src/instrumentation.ts`; backend profile guard in `backend/src/main/java/com/heroine/ev/common/config/ProductionConfigGuard.java` and `backend/src/main/resources/application-prod.yml`.
- **Verified behavior:**
  - Production startup fails closed when `DATABASE_URL` (or split `DB_HOST`/`DB_NAME`/`DB_USERNAME`/`DB_PASSWORD`), `OTP_HASH_SECRET` (minimum 32 characters), `NEXT_PUBLIC_SITE_URL` (valid HTTPS), `NEXT_PUBLIC_API_BASE_URL` (valid absolute URL without embedded credentials), `RESEND_API_KEY` (`re_...`, minimum length), `RESEND_FROM_EMAIL` (`@heroineev.com`), `RESEND_WEBHOOK_SECRET`, or `ADMIN_NOTIFICATION_EMAIL` is missing or malformed.
  - Partial payment-gateway credential pairs are rejected; invalid `HEROINE_TRUSTED_PROXY_HOPS` values are rejected.
  - Validation errors never include secret values; this is asserted by `tests/phase48_1_hardening.test.mjs`.
  - Backend `ProductionConfigGuard` requires datasource credentials, verified HTTPS non-wildcard CORS origins, `cookie-secure=true`, and `trust-forwarded-headers=false` in the `prod` profile.
- **Residual risk (operational):** The Next.js runtime validator does **not** require `HEROINE_REQUIRE_OTP_GRANT=true` in production. The production deployment checklist must set it explicitly; see sections 2.4 and 5.

### 2.2 Trusted proxy and client-IP derivation

- **Implementation:** `src/lib/http/client-ip.ts`; OTP route `src/app/api/auth/otp/send/route.ts`.
- **Verified behavior:**
  - Default `HEROINE_TRUSTED_PROXY_HOPS=0` ignores `X-Forwarded-For` and `X-Real-IP`; all clients map to the shared key `direct-peer-unverified`.
  - When configured, only integer values `0`–`10` are accepted; the client address is selected from the right side of `X-Forwarded-For` at the configured trusted-hop depth; malformed or missing entries fall back to the shared key.
  - `tests/phase48_1_hardening.test.mjs` confirms spoofed forwarding headers do not bypass the 10-request / 15-minute OTP limit (`429` on request 11).
- **Residual risk (operational):** With hops `0` behind a reverse proxy, all users share one rate-limit bucket (availability risk, not a spoofing bypass). Set the exact reviewed hop count for the deployed proxy chain.

### 2.3 OTP issuance, verification, and rate limiting

- **Implementation:** `src/lib/email/otp-service.ts`; routes `src/app/api/auth/otp/send/route.ts` and `src/app/api/auth/otp/verify/route.ts`.
- **Verified behavior:**
  - Six-digit OTP generated with cryptographically secure randomness; stored as HMAC-SHA256 with the server secret and a per-challenge random salt; comparison uses `timingSafeEqual`.
  - TTL 10 minutes; maximum 5 attempts; 60-second per email+purpose cooldown; IP limit 10 requests per 15 minutes.
  - PostgreSQL path uses an atomic upsert on `rate_limit_buckets` and row-locked OTP challenge update (`FOR UPDATE`); production fails closed without durable PostgreSQL persistence (`assertDurablePersistenceReady`).
  - Purpose is bound into the OTP scope and challenge; wrong-purpose verification fails; consumed challenges are marked consumed.
  - Disposable PostgreSQL test verifies concurrent OTP consumption and restart replay behavior.
- **Residual risk:** In-memory fallback remains for non-production/mock tests only; it is not permitted in production because durable persistence is asserted.

### 2.4 OTP verification grants, replay prevention, and reservation/test-ride submission

- **Implementation:** `consumeOtpVerificationToken()` in `src/lib/email/otp-service.ts`; `src/app/api/reservations/route.ts`; `src/app/api/test-rides/route.ts`; durable workflows in `src/lib/operations/durable-workflows.ts` and `src/lib/operations/idempotency.ts`.
- **Verified behavior:**
  - Grant tokens are HMAC-signed and bind email, purpose, expiry, and grant ID (`jti`).
  - Consumption binds the expected operation (`RESERVATION` → `RESERVATION_SUBMIT`; `TEST_RIDE` → `TEST_RIDE_SUBMIT`). A wrong-operation attempt is rejected without consuming the grant.
  - In PostgreSQL, consumption is a single atomic `UPDATE ... WHERE consumed_at IS NULL AND expires_at > now`, preventing concurrent double-use and restart replay.
  - The route consumes the grant **before** direct persistence or backend forwarding. `tests/phase48_1_hardening.test.mjs` confirms a replayed token returns `401` before the backend is called; durable PostgreSQL tests confirm restart replay is blocked.
  - Reservation/test-ride durable workflows retain duplicate guards, pessimistic locking, idempotency, and outbox atomicity; these passed against real PostgreSQL.
- **Verified runtime behaviour (with `HEROINE_REQUIRE_OTP_GRANT=true`):** Production server returns `401` for reservation and test-ride submissions that omit the grant, while the backend is not contacted.
- **Residual risk (operational):** The route requires a grant when `HEROINE_REQUIRE_OTP_GRANT === 'true'` or `HEROINE_NEXT_PG_DIRECT === 'true'`. If a production deployment sets neither flag, submissions would no longer be grant-gated. This must be set explicitly before release (see finding `SEC-01`).
- **Design note:** Grant consumption is intentionally before downstream persistence, so a failed backend/downstream attempt burns the grant and requires a new OTP verification to retry. This favors replay prevention over retry convenience.

### 2.5 Session cookie, authentication, and logout

- **Implementation:** `backend/src/main/java/com/heroine/ev/identity/AuthController.java`, `AuthService.java`, `TokenHashUtil.java`, `common/security/SessionAuthFilter.java`, `SessionResolverService.java`; frontend `src/lib/auth/admin-session.ts`.
- **Verified behavior:**
  - Session tokens are 32 random bytes from `SecureRandom` (URL-safe base64); only the SHA-256 hash is stored in `auth_sessions`.
  - Session TTL is 7 days; revoked/expired sessions and non-ACTIVE users are rejected; session touch is atomic.
  - Cookie is `HEROINE_SESSION`, `HttpOnly`, `Path=/`, `SameSite=Lax`, and `Secure` when `app.security.cookie-secure=true` (enforced in production by `ProductionConfigGuard`).
  - Failed-login attempts are rate-limited and lock the account after 5 failed attempts for 15 minutes; login does not reactivate suspended/disabled accounts (covered by backend regression tests).
  - Frontend admin authorization extracts only the exact case-sensitive `HEROINE_SESSION` cookie, forwards only that cookie to `/auth/me`, requires `status=ACTIVE`, and fails closed on network/backend errors or missing allowed role.
- **Verification:** `tests/phase48_1_hardening.test.mjs` (session extraction and `/auth/me` role/status cases); backend Maven suite `mvn -B test`: 40 tests, 0 failures, 0 errors, 0 skipped, BUILD SUCCESS (includes `AuthSecurityIntegrationTest` and `SecurityVerificationTest` session/RBAC regressions).

### 2.6 CSRF and CORS

- **Backend implementation:** `backend/src/main/java/com/heroine/ev/common/security/CsrfHeaderFilter.java`, `SecurityConfig.java`, `common/config/AppCorsProperties.java`, `ProductionConfigGuard.java`.
- **Verified behavior:**
  - Spring Security CSRF is disabled only because a custom filter enforces anti-CSRF for state-changing requests when a session cookie is present or the path is `/api/v1/account/**`, `/api/v1/admin/**`, `/api/v1/auth/logout`, or `/api/v1/auth/logout-all`.
  - Required custom header is exactly `X-Requested-With: HEROINE-EV`; an `Origin` header, when present, must be in the configured CORS allow-list. Missing/invalid header or untrusted origin returns `403 CSRF_FAILED`.
  - Production configuration rejects wildcard, non-HTTPS, and loopback CORS origins.
  - Backend `SecurityVerificationTest`, `Phase36SecurityRegressionTest`, and `ProductionConfigGuardTest` (part of the executed Maven suite: 40/40 pass) exercise the CSRF filter (missing header and untrusted origin rejected), production CORS rejection, and security regressions.
- **Next.js/API-route posture:** The only state-changing Next.js admin route in scope (`POST /api/admin/outbox/process`) requires the exact session cookie and backend role verification. Cross-site cookie behavior is constrained by `SameSite=Lax` and the absence of permissive CORS. There is no separate CSRF token on that Next.js route; this is documented as a defense-in-depth consideration (`SEC-03`), while all browser-facing backend mutations are covered by the custom CSRF filter.

### 2.7 RBAC, admin authorization, and IDOR protections

- **Backend implementation:** `SecurityConfig.java` (`/api/v1/admin/**` requires `ADMIN` or `DEALER_ADMIN`; all other routes require authentication except an explicit public allow-list); controller `@PreAuthorize` rules in admin/business controllers; role/permission authorities populated in `SessionResolverService`.
- **Frontend admin routes:**
  - `GET /api/admin/email-health` allows `ADMIN` and `DEALER_ADMIN`; `POST /api/admin/outbox/process` allows only `ADMIN` and `OPERATIONS_MANAGER`.
  - Both use `authorizeAdminSession()` against the backend `/auth/me` and return `401` on missing/malformed cookie, inactive account, wrong role, or backend failure.
  - Production browser check confirmed unauthenticated requests to both endpoints return `401`.
- **Admin UI:** Admin pages are static/client-rendered under a client-side staff-role gate and are marked `noindex, nofollow`; no sensitive dashboard data is embedded in the static shell, and all data/actions rely on backend or Next.js route authorization. Server-side page redirect is not implemented (`SEC-04` defense-in-depth note only).
- **Existing regression coverage:** Backend tests cover suspended-user reactivation, platform-user status changes by dealer admins, admin self-disable prevention, session revocation on disable, dealer isolation, customer ownership/IDOR, and privilege-escalation rejection. Executed backend Maven suite `mvn -B test`: **40/40 pass, 0 failures/errors/skipped, BUILD SUCCESS**.

### 2.8 Security headers, CSP, and HSTS

- **Implementation:** `src/lib/security/security-headers.ts`; applied globally through `next.config.ts` headers.
- **Verified behavior (observed on local production server):**
  - `Content-Security-Policy`: `default-src 'self'`; exact payment origins for script/connect/frame/form; `object-src 'none'`; `base-uri 'self'`; `frame-ancestors 'self'`; `manifest-src 'self'`; `worker-src 'self' blob:`; `upgrade-insecure-requests` in production HTTPS configuration; no wildcard source expressions; no `'unsafe-eval'` in production.
  - `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and restricted `Permissions-Policy`.
  - `Strict-Transport-Security` is omitted unless `HEROINE_ENABLE_HSTS=true` **and** `NEXT_PUBLIC_SITE_URL` is a non-loopback HTTPS origin. In the smoke audit HSTS was absent because HSTS enablement was not set; production must set `HEROINE_ENABLE_HSTS=true` for the verified HTTPS deployment.
- **Known limitation:** `script-src` includes `'unsafe-inline'` because the app does not yet use nonce-based CSP for Next.js inline hydration scripts. No wildcard hosts are allowed. This is recorded as a future hardening item, not a Phase 50 blocker.
- **Material Symbols:** CSP `connect-src`/`style-src`/`font-src` allow the Google Fonts origins needed by the current external Material Symbols stylesheet; self-hosting remains an owner decision (`OD-06`).

### 2.9 Payment fail-closed and settlement security

- **Implementation:** `src/lib/commerce/gateway-adapter.ts`, `src/lib/commerce/payment-settlement.ts`, `src/app/api/commerce/webhooks/payment/route.ts`, `src/app/api/commerce/payments/initiate/route.ts`, `src/lib/commerce/pricing-authority.ts`, `src/lib/pricing/owner-decisions.ts`.
- **Verified behavior:**
  - With no gateway credentials, `/api/commerce/pricing` reports `gateway.configured=false`, `paymentEligible=false`, and a gateway blocked reason; `/api/commerce/payments/initiate` returns `503 GATEWAY_NOT_CONFIGURED`.
  - Even when credentials are present, `initiateGatewayPayment()` returns `GATEWAY_NOT_CONFIGURED` with "requires live sandbox API activation"; no live provider order is created by this code.
  - Veloce Urban pricing remains blocked by `PHASE48.1-PRICING-001` (frontend INR 119,900 vs backend V3 seed INR 114,900); pricing response reports the blocker and `paymentEligible=false`.
  - Payment webhook route rejects missing signature headers (`401`), missing gateway secret (`503`), invalid signatures (`401`), and malformed payloads; Razorpay HMAC and Cashfree HMAC+timestamp verification use `timingSafeEqual`; Cashfree enforces a 300-second timestamp replay window.
  - Settlement normalizes and validates events, requires matching provider/order/payment identity, exact INR whole-rupee amount equal to both payment and order totals, and legal state-machine transitions.
  - PostgreSQL settlement inserts a unique `(provider, event_id)` record idempotently, locks payment/order rows with `FOR UPDATE`, rejects duplicate/unknown mappings, records discrepancies for manual review, and rolls back on concurrent update. In production without PostgreSQL it fails closed.
  - `tests/phase48_1_payment_settlement.test.mjs` (8 tests) covers signature/auth, duplicates, late events, mismatch discrepancies, state transitions, production fail-closed, and transactional PG path; disposable PostgreSQL test 2/2 verifies concurrency and reconciliation.
- **Residual activation risks (must be resolved before any live gateway enablement):**
  1. `POST /api/commerce/payments/initiate` does not explicitly check `pricing.paymentEligible` before calling `initiateGatewayPayment()`; today this is safe because the adapter always returns `GATEWAY_NOT_CONFIGURED`, but a future live adapter must add that check (covering owner pricing blocker and unverified accessories).
  2. Webhook secrets and gateway credentials are absent; settlement must remain disabled until OD-04 approval, provider selection, verified sandbox/live activation, webhook configuration, and explicit owner approval.
  3. Existing verified webhook settlement is implemented for verified events only; no production payment credentials or live settlement were exercised.

### 2.10 Disposable PostgreSQL isolation controls

- **Implementation:** `scripts/test/run-disposable-postgres.ps1`, `scripts/test/run-disposable-postgres.sh`, `tests/helpers/disposable-postgres-guard.mjs`, backend `PostgresTestIsolationGuard.java`.
- **Verified behavior:**
  - Requires explicit opt-in (`HEROINE_TEST_MODE=disposable-postgres`), run identity, ownership marker, loopback host, non-default/random port, and explicit non-production database name.
  - Refuses inherited `DATABASE_URL`, `PG*`, `SPRING_DATASOURCE_URL`, and other connection overrides.
  - Creates and removes its own temporary cluster directory; no production or pre-existing database connection was used.
  - Guard tests passed 9/9 standalone and inside the runner.

## 3. Security Findings and Residual Risks

| ID | Severity | Finding | Current handling | Required action before release |
|---|---|---|---|---|
| SEC-01 | Medium (configuration) | `HEROINE_REQUIRE_OTP_GRANT` is not enforced by production runtime validation; if neither `HEROINE_REQUIRE_OTP_GRANT=true` nor `HEROINE_NEXT_PG_DIRECT=true` is set, reservation/test-ride routes do not require an OTP grant. | `tests/phase48_1_hardening.test.mjs` and the production browser/API check verify the gate **when set true**; `.env.example` documents `HEROINE_REQUIRE_OTP_GRANT=true`. | Set `HEROINE_REQUIRE_OTP_GRANT=true` in production configuration; consider making the runtime guard require it in a future code change. |
| SEC-02 | Medium (pre-activation) | Payment initiation route does not explicitly reject `pricing.paymentEligible === false`; current fail-closed adapter prevents initiation. | Adapter always returns `GATEWAY_NOT_CONFIGURED`; pricing API blocks Veloce and unverified accessories. | Add `paymentEligible` enforcement before implementing any live gateway adapter; do not activate gateway until OD-04 approved. |
| SEC-03 | Low | Next.js admin mutation route relies on `SameSite=Lax` cookie and no permissive CORS rather than a custom CSRF header; backend mutations have `CsrfHeaderFilter`. | Exact session cookie + backend role verification; cross-site POST cookie omission expected; no CORS allow-list configured for browser cross-origin calls. | Keep `SameSite=Lax`/Secure production cookie; consider adding explicit Origin/header check if the Next.js admin API expands. |
| SEC-04 | Low | Admin UI route pages are client-gated; no server-side redirect for unauthenticated page loads. | Static shell contains no sensitive data; all admin APIs and backend routes enforce server-side session/role checks; admin routes are `noindex`. | Optional defense-in-depth: server-side guard/redirect for admin pages in a future phase. |
| SEC-05 | Low | Trusted proxy hops default `0` makes all clients share one OTP rate-limit bucket in production behind a proxy. | Default prevents X-Forwarded-For spoofing; runtime warning emitted when hops=0. | Set exact reviewed `HEROINE_TRUSTED_PROXY_HOPS` for the production proxy chain. |
| SEC-06 | Low | CSP allows `'unsafe-inline'` scripts (required for current Next.js inline hydration without nonce middleware). | No wildcard origins; production excludes `'unsafe-eval'`; tests assert no wildcard. | Future nonce/hash CSP hardening; not a release blocker for this audit. |
| SEC-07 | Info | Phase 48.1 report documents referenced by README are absent from `docs/` (no `PHASE_48_1_*` files). | Implementation and tests exist; no source was changed or invented. | Owner/documentation follow-up to reconcile missing reports; not a runtime security defect. |

## 4. Verification Limitations

- No external penetration test, dynamic fuzzing, or formal security audit was performed.
- No production VPS, production database, live payment provider sandbox, or real email/SMS delivery was contacted.
- Backend runtime tests use H2 in-memory except the explicitly disposable PostgreSQL migration/integration run; production PostgreSQL behavior for the tested paths was exercised only in that isolated cluster.
- No manual screen-reader session or real-device testing was performed; browser/accessibility evidence is automated axe-core plus keyboard/layout checks.
- The PIB source archive and live network evidence were not re-fetched in Phase 50.0; network claims remain source-cited pending live recheck and owner evidence.

## 5. Security Conclusion

Within the inspected code and executed test scope, the fail-closed controls for runtime configuration, trusted client IP derivation, OTP issuance/verification, single-use verification grants, session handling, backend CSRF/CORS, RBAC, security headers, payment webhook verification/settlement, and disposable PostgreSQL isolation are implemented and verified. No critical or high-severity code defect was found in the inspected scope. Production release remains blocked by the open owner decisions and the deployment configuration prerequisites recorded in `docs/PHASE_50_0_OWNER_DECISION_REGISTER.md` and `docs/PHASE_50_0_RELEASE_READINESS_REPORT.md`, including `SEC-01` and `SEC-02`.
