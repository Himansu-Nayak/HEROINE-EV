# Phase 49.0 — Final QA Report

- **Date:** 2026-12-20
- **Branch:** `feat/phase49-odisha-wide-brand-transformation`
- **Baseline commit:** `18b14a0` (working tree uncommitted; no commit/push/deploy performed)
- **Scope:** Final verification after the Phase 49.0 brand, content, design, accessibility, and SEO changes, including the post-audit accessibility/CSP fixes.
- **Final status:** **CONDITIONALLY COMPLETE** — all executable code/design/QA checks listed below passed; remaining conditions are owner-supplied verification evidence and business/legal decisions (section 9), plus one integration test requiring a disposable PostgreSQL instance that was not provisioned.

## 1. Environment

| Item | Value |
|---|---|
| Node.js | v25.9.0 |
| npm | 11.12.1 |
| Next.js | 16.4.6 (production build, `next start` on `127.0.0.1:3099`) |
| Browser automation | Playwright 1.65.2 (Chromium, headless) |
| Accessibility engine | axe-core 4.14.1 (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`) |
| Server env | `NODE_ENV=production`, `NEXT_PUBLIC_SITE_URL=https://heroineev.com`, `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:58123/api/v1`, synthetic placeholder `DATABASE_URL` / `OTP_HASH_SECRET` / Resend values (no real secrets, no production systems touched) |
| Backend | Not running. API-dependent UI was verified in its offline/error states; API contract behaviour is covered by the Node test suite. |

## 2. Static Checks (must-pass gates)

| Check | Result | Evidence |
|---|---|---|
| `npm run typecheck` (`tsc --noEmit`) | **PASS** (exit 0) | Executed after final code edits. |
| `npm run lint` (`eslint .`) | **PASS** (exit 0, 0 errors, 0 warnings) | Final run after removing the temporary QA script from the repo root. |
| `npm run build` (production build with smoke env) | **PASS** (exit 0) | Next.js 16.4.6 compiled and generated 82 pages/routes. Final build executed after the final heading/CSP edits and before the final browser audit. |
| Node test suite (`node --test tests/*.test.mjs`, excluding `phase26_postgres_integration.test.mjs`) | **PASS** — 100/100 tests, 0 failures (exit 0) | Final run after the last code edits; includes `tests/phase49_odisha_brand.test.mjs` 5/5. |
| `tests/phase26_postgres_integration.test.mjs` | **NOT EXECUTED** | Requires the disposable PostgreSQL harness (`scripts/test/run-disposable-postgres.ps1` / `npm run test:postgres`). No disposable Postgres instance was provisioned in this session. |

## 3. Browser Audit — Routes, Rendering, Responsive Layout

Final post-fix audit: **43 routes** at **2 viewports** (desktop 1440×900, mobile 390×844) = **86 route/viewport checks** against the local production build.

| Metric | Final result |
|---|---|
| HTTP status | 200 on all 86 checks |
| Route errors / page errors | 0 |
| `<h1>` count | Exactly 1 on all 86 checks (no missing or duplicate h1) |
| Horizontal overflow | 0 occurrences (`scrollWidth <= innerWidth + 1`) |
| Images missing `alt` | 0 |
| Console errors (desktop) | 0 |
| Console errors (mobile) | 0 |
| Failed local asset requests | 0 meaningful failures; 3 `net::ERR_ABORTED` RSC/chunk prefetches on `/menu` caused by navigation abort (Next.js speculative prefetch, not an asset or route failure) |

Earlier 7-viewport responsive sweep (360, 390, 430, 768, 1024, 1440, 1920 px) across all 43 routes also recorded zero overflow and zero viewport errors. Full evidence files (outside the repo):

- Earlier sweep + SEO/interaction results: `C:\Users\himan\AppData\Local\Temp\opencode\p49-final-browser.json`
- Final post-fix browser + axe audit: `C:\Users\himan\AppData\Local\Temp\opencode\p49-final-audit.json`

### Audited routes (43)

`/`, `/menu`, `/vehicles`, `/vehicles/pulse-s`, `/vehicles/apex-gt`, `/vehicles/veloce-urban`, `/vehicles/compare`, `/vehicles/configure`, `/pricing`, `/accessories`, `/test-ride`, `/test-ride/book`, `/test-ride/pass`, `/dealers`, `/dealers/indiranagar`, `/charging`, `/charging/locator`, `/charging/coverage`, `/charging/calculator`, `/reserve`, `/contact/inquiry`, `/academy`, `/ownership`, `/ownership/service/book`, `/ownership/service-centres`, `/ownership/warranty`, `/ownership/roadside`, `/ownership/support`, `/technology`, `/about`, `/about/sustainability`, `/about/investors`, `/newsroom`, `/careers`, `/privacy`, `/terms`, `/compliance`, `/account/login`, `/account/register`, `/account/forgot-password`, `/admin`, `/savings-calculator`, `/compare`.

## 4. Accessibility (WCAG 2.2 AA target)

### 4.1 Automated axe-core results

- Final run: **86/86 route/viewport checks passed with 0 violations** for tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, and `best-practice`, on desktop 1440 and mobile 390 across all 43 audited routes.
- Issues discovered during the broader final axe pass and fixed in code before the final re-run:
  1. `landmark-unique` on `/test-ride/book` → unique labels added to announcement bar and booking summary landmarks.
  2. `heading-order` on `/vehicles/configure` → `PrecisionAssembly`/`EnergyPath` titles promoted to `h2`, accessory names to `h3`.
  3. `nested-interactive` + `target-size` on `/ownership/service-centres` → card `role="button"` wrapper removed; explicit heading `<button>` selection control and 44px-tall book-service link added.
  4. `color-contrast` (3.53:1) on `/ownership/roadside` pink CTAs → text switched to deep-black on Heroine Pink.
  5. `target-size` obstruction from `MotionPauseControl` on mobile account pages → class composition fixed so `hidden lg:inline-flex` hides the control below `lg`.
  6. Earlier `label-content-name-mismatch` from icon ligatures → icon rendered as empty `data-icon` span with CSS `::before` ligature.
- Earlier fixes retained: skip link (`#main-content`) as first focusable element on consumer pages, reduced-motion handling, visible focus styles, unique nav landmarks.

### 4.2 Keyboard, focus & motion checks

- Keyboard focus order on the homepage begins with `Skip to main content` (`href="#main-content"`, target `main#main-content` exists).
- `EnergyPath` interactive schematic: nodes are focusable with visible labels including on-screen titles; pressing Enter on the `CELL A` node sets `aria-pressed="true"` and updates the detail panel.
- Mobile navigation at 390px: menu button toggles `aria-expanded`, drawer opens as a 390×764 `role="dialog"` (`aria-label="Mobile Navigation"`) starting at y=80 with the first link visible, and closes via the Close navigation button (drawer removed from DOM).
- Reduced-motion smoke test (earlier audit): homepage `<h1>` remained visible with `reducedMotion: 'reduce'`; no content depends on animation completion.

### 4.3 Not covered

- No manual screen-reader session (NVDA/VoiceOver/TalkBack) and no real-device hardware testing were performed; results rely on axe-core automation and keyboard interaction checks.

## 5. SEO, Metadata, Structured Data & Crawl Hygiene

Verified from the rendered production pages and earlier browser audit:

- All 43 routes returned HTTP 200 with non-empty `<title>`, meta description, canonical URL, and `og:title`.
- `<html lang="en-IN">`; homepage title `ODISHA. POWERED BY ELECTRIC. | HEROINE-EV`; Odisha-first title/description template applied site-wide.
- Open Graph and Twitter card metadata present; homepage OG title/description contain the Odisha positioning and source-qualified network line.
- Homepage JSON-LD parses as valid JSON (`Organization` + `WebSite` graph, legal name `Kampa Infra and Renewable Energy Developer Private Limited`, `areaServed` Odisha, `inLanguage: en-IN`); vehicle pages emit their existing Product structured data.
- `robots.txt` (HTTP 200): `Allow: /`, `Disallow: /account/`, `Disallow: /admin/`, `Disallow: /api/`, `Sitemap: https://heroineev.com/sitemap.xml`.
- Intended `noindex`: `/dealers/indiranagar` (`noindex, follow`), `/account/login`, `/account/register`, `/account/forgot-password` (dashboard layout `noindex, follow`), `/admin` (`noindex, nofollow`).
- `sitemap.xml` (HTTP 200) includes `/charging/coverage`, `/charging/locator`, `/charging/calculator`, `/vehicles/configure`, `/contact/inquiry` and excludes `/dealers/indiranagar` and redirect aliases.
- Homepage copy verification: contains `ODISHA. POWERED BY ELECTRIC.`, `400+ EV Stations`, PIB source reference, and no legacy brand terms (`SuperGrid`, `Synapse`, `Elegance in Motion`, `Aura`).
- Odd/truncated heading text check: `/charging` h1 renders `POWER YOUR JOURNEY.ODISHA. POWERED BY ELECTRIC.` (no visual issue observed; copy review recommended if spacing is undesired).

## 6. Functional Interactions

| Flow | Verified behaviour |
|---|---|
| Charging locator district discovery | 30 district entries initially; `Coastal` filter → 7; search `Puri` → 1; impossible search → "No districts match your search"; Reset → 30 restored. |
| Mobile menu | Opens/closes as described in 4.2; no overflow at 390px. |
| EnergyPath schematic | Keyboard focus + Enter selects node and changes displayed details; mode buttons use `aria-pressed`. |
| Preserved features | Auth/OTP, profiles, catalogue, configurator, reservations, test rides, dealer registry, service/warranty/roadside/support, dashboards, CRM, notifications, email, payments (fail-closed), RBAC remain in code and covered by the Node test suite. API-driven flows beyond their offline UI states were not exercised against a running backend. |

## 7. Performance Observation (Local Production Server)

Measured in a fresh headless Chromium context at 1440×900 against `127.0.0.1:3099` (loopback, no network throttling, no CDN; not a Lighthouse audit):

| Metric | Value |
|---|---|
| First Contentful Paint (browser paint entry) | 600 ms |
| DOMContentLoaded | 721 ms |
| Load event end | 2,193 ms |
| Wall time for `page.goto(..., waitUntil: 'load')` | 2,201 ms |
| Resources loaded (homepage) | 57 |
| Transfer size (homepage fresh context) | 2,564,090 bytes (~2.6 MB) |

Material Symbols font status verified as `loaded` in the browser after the CSP `connect-src` fix; icons render through the `data-icon` pseudo-element. No new runtime dependencies were added in Phase 49.0.

## 8. Console, Network & CSP Notes

- The first post-fix audit build (built without embedded public API URL) surfaced CSP `connect-src` violations for the `fonts.googleapis.com` preconnect hints and `localhost:8080` API fallbacks. Resolution:
  - Added `https://fonts.googleapis.com` and `https://fonts.gstatic.com` to `connect-src` in `src/lib/security/security-headers.ts` (exact origins, no wildcards; existing CSP test still passes).
  - Final build and server were run with `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:58123/api/v1`, matching the CSP `connect-src` API origin in `next.config.ts`.
- Final audit: **0 console errors** on desktop and mobile across all 86 route/viewport checks.
- No backend was running on `127.0.0.1:58123`; deliberate offline API connection-refused messages were filtered as expected environment noise, and API-dependent pages rendered their intended empty/error states. The remaining 3 `ERR_ABORTED` entries were aborted Next.js RSC prefetch requests on `/menu` during page navigation.
- Earlier transient `net::ERR_NETWORK_IO_SUSPENDED` logo failures on `/contact/inquiry` did not reproduce in the post-fix audit (0 failed local assets).

## 9. Honest Limitations & Conditions

1. **PIB live recheck pending:** the 606 installed stations (165 fast + 441 slow, 16 Dec 2025, PRID=2204635) remain `SOURCE_CITED_PENDING_LIVE_RECHECK`. The source figures come from existing repository evidence; the official page/annexure was not re-archived with a hash in this session.
2. **HEROINE-EV verified counts remain 0:** no documentary or OCPP evidence exists in-repo for owned/operated/partner/planned stations, verified coordinates, dealer addresses, or service-centre locations. All such counts remain 0 and no map pins are shown.
3. **PostgreSQL integration test not run:** `tests/phase26_postgres_integration.test.mjs` needs the disposable PostgreSQL harness; not executed here.
4. **No backend/end-to-end API run:** UI checks used a static production frontend with no API server; form submissions and authenticated dashboard data were not exercised live in this session.
5. **Not a Lighthouse/field performance audit:** performance numbers are local loopback observations only.
6. **Manual assistive-technology testing not performed** beyond automated axe-core and keyboard checks.
7. **Business/legal owner decisions still open:** `PHASE48.1-PRICING-001` (Veloce Urban price conflict), final vehicle spec caveats, legal copy (`terms`, `privacy`), dealer sender identities, Material Symbols self-hosting decision, and payment gateway enablement (still fail-closed).
8. **No deployment:** production freeze respected; no commit, push, VPS, or production database action was taken.

## 10. Final Verdict

**CONDITIONALLY COMPLETE.** Phase 49.0 brand transformation, centralized Odisha network truth model, content/design rewrites, accessibility fixes, and SEO work are implemented in the uncommitted working tree on `feat/phase49-odisha-wide-brand-transformation`. All executed gates pass: typecheck, lint, production build, Node test suite (excluding the unprovisioned PostgreSQL integration test), 86/86 browser route checks on desktop and mobile, and 86/86 axe WCAG 2.2 AA/best-practice scans with zero violations. Completion is conditional only on the owner-side verification evidence, business/legal approvals, and optional disposable-PostgreSQL integration run listed in section 9.
