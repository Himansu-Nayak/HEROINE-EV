# HEROINE-EV — SECURITY AUDIT (PHASE 13I)

**Date:** 2026-12-01  
**Scope:** Security headers, Zod validation, dependency vulnerabilities (`npm audit`), secrets, XSS/injection vectors, rate limiting, and API data exposure.

---

## 1. Security Findings

| ID | Severity | Finding | Evidence | Recommended Fix | Status |
|---|---|---|---|---|---|
| **SEC-01** | **High** | `zod <4.6.6` dependency advisory (`GHSA-mrhx-c7xc-m3w5`: memory exhaustion on oversized constrained collections) | `npm audit --json` reported `1 high` vulnerability on `zod` (`^3.24.2` in `package.json`) | Plan controlled upgrade to `zod@4.6.7+` with full schema regression testing (deferred from Phase 13 fix loop to avoid breaking major dependency upgrade during audit) | Open (Documented) |
| **SEC-02** | **High (Prod)** | No rate limiting or bot/spam protection on 8 public `POST /api/*` endpoints | Inspected all `src/app/api/*/route.ts` files — no rate limiter or Turnstile/CAPTCHA check | Add Redis/Upstash rate limiting + bot protection before production | Open (Prod Blocker) |
| **SEC-03** | **High (Prod)** | Prototype authentication on `/account/login` | `src/app/(dashboard)/account/login/page.tsx` redirects to `/account` on any 4+ char OTP; `/account/*` routes have no server-side session guard | Implement OAuth 2.0 / OIDC + Next.js middleware session verification | Open (Prod Blocker) |
| **SEC-04** | **Medium** | API routes echo `...parsed.data` in JSON responses | `/api/test-rides`, `/api/service-bookings`, `/api/warranty-claims`, `/api/roadside`, `/api/reservations` return submitted fields in response | Return minimal confirmation DTOs (`id`, `status`, `createdAt`) in production | Open (Prod) |
| **SEC-05** | **Low / Info** | `next.config.ts` security headers verified on all routes | `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` verified by `tests/e2e_routes.mjs` | Add `Content-Security-Policy` and `Strict-Transport-Security` (HSTS) at CDN/edge before production | Partially Met |
| **SEC-06** | **Pass** | No committed secrets or `dangerouslySetInnerHTML` | Only `.env.example` in root; `0` occurrences of `dangerouslySetInnerHTML` across `src/` | Keep enforced via CI lint/secret scan | Verified Pass |
