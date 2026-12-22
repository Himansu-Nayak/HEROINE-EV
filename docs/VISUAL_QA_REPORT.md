# HEROINE-EV — VISUAL QA & DESIGN FIDELITY REPORT (PHASES 13B–13D)

**Date:** 2026-12-01  
**Visual QA Status:** **NOT VERIFIED** (Browser automation & headless screenshot capture unavailable in current environment)

---

## 1. Phase 13B — Tooling Availability & Recovery Attempt

| Tool / Method | Status | Evidence |
|---|---|---|
| `chrome_devtools` MCP (Browser Subagent) | Unavailable | Timed out (`context deadline exceeded`) on connection to Chrome remote debugging port |
| `playwright` / `puppeteer` / `lighthouse` | Not installed | `require.resolve(...)` and `where.exe` confirmed none are installed |
| `chrome.exe --headless=new --screenshot` | Failed in sandbox | Exited without generating output PNG |
| `msedge.exe --headless=new --screenshot` (custom `--user-data-dir`) | Failed in sandbox | Exited without generating output PNG |

Per Phase 13B directives, unnecessary dependencies were **not** installed and repeated failed browser attempts were halted. Live rendered visual QA is honestly recorded as **NOT VERIFIED**.

---

## 2. Phase 13C — Visual Screenshot QA Matrix

All 36 pages across Priorities 1–6 require live capture at **1440px (Desktop)**, **768px (Tablet)**, and **390px (Mobile)** when Chrome remote debugging or Playwright is available:

| Priority | Group | Pages | 1440px | 768px | 390px | Status |
|---|---|---|---|---|---|---|
| **P1 — Core Experience** | 8 pages | `/`, `/menu`, `/vehicles`, `/vehicles/pulse-s`, `/vehicles/compare`, `/pricing`, `/test-ride`, `/test-ride/book` | NOT VERIFIED | NOT VERIFIED | NOT VERIFIED | Pending browser |
| **P2 — Customer Journey** | 6 pages | `/reserve`, `/dealers`, `/dealers/indiranagar`, `/charging`, `/charging/locator`, `/charging/calculator` | NOT VERIFIED | NOT VERIFIED | NOT VERIFIED | Pending browser |
| **P3 — Ownership** | 6 pages | `/ownership`, `/ownership/service/book`, `/ownership/service-centres`, `/ownership/warranty`, `/ownership/roadside`, `/ownership/support` | NOT VERIFIED | NOT VERIFIED | NOT VERIFIED | Pending browser |
| **P4 — Brand** | 6 pages | `/technology`, `/about`, `/about/sustainability`, `/about/investors`, `/newsroom`, `/careers` | NOT VERIFIED | NOT VERIFIED | NOT VERIFIED | Pending browser |
| **P5 — Portal** | 7 pages | `/account`, `/account/garage`, `/account/bookings`, `/account/service`, `/account/documents`, `/account/settings`, `/account/login` | NOT VERIFIED | NOT VERIFIED | NOT VERIFIED | Pending browser |
| **P6 — Legal** | 3 pages | `/privacy`, `/terms`, `/compliance` | NOT VERIFIED | NOT VERIFIED | NOT VERIFIED | Pending browser |

Additional verified non-visual checks (via `tests/e2e_routes.mjs`):
- Redirects `/compare` → `/vehicles/compare` and `/savings-calculator` → `/charging/calculator`, plus `/test-ride/pass`, `/accessories`, and all 36 routes above returned **HTTP 200** (41/41 routes verified).

---

## 3. Phase 13D — Code-Level Design Token & Asset Fidelity Check

While live pixel rendering is **NOT VERIFIED**, static inspection of `src/app/globals.css`, `src/app/layout.tsx`, and `src/data/image-manifest.json` confirms:
- **Palette Tokens:** `Kinetic Telemetry` dark tokens configured (`#0B0B0B` deep-black, `#111111` onyx, `#F04491` Heroine Pink primary, `#16A66A` Kinetic Electric Green secondary, `#E5E2E1` on-surface).
- **Typography:** Self-hosted `Space Grotesk` (`@fontsource/space-grotesk`), `Geist` (`geist`), and `JetBrains Mono` (`@fontsource/jetbrains-mono`) are wired into `@theme inline` CSS variables.
- **Iconography:** `Material Symbols Outlined` loaded via Google Fonts stylesheet `<link>` in `src/app/layout.tsx` (note: requires internet access at client runtime).
- **Image Assets:** 59/63 Stitch images vendored locally to `public/images/stitch/` and 4 bespoke fallbacks in `public/images/bespoke/`; `tests/integrity.test.mjs` verified 100% of referenced local `/images/` paths exist on disk.

### Action Required to Complete Visual QA
Run Chrome with `--remote-debugging-port=9222` outside the sandbox (or install Playwright in a CI/local QA runner) and capture the 36-page × 3-viewport matrix against `http://localhost:3000`.
