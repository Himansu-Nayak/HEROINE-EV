# HEROINE-EV — PHASE 13.1 FUNCTIONAL RETEST

**Date:** 2026-12-01  
**Environment:** `http://localhost:3000` via Headless Chrome `158` CDP (`scratch/cdp_interact_a11y_perf.mjs`)

---

| Area | Test Case | Result | Evidence |
|---|---|---|---|
| **Header Search Modal** | Click `Search HEROINE-EV`, verify modal opens, press `Escape` | **PASS** | `searchModalOpen: true` |
| **Header Mega-Menu** | `Escape` closes menu cleanly | **PASS** (partial click selector) | `megaMenuClosedOnEsc: true` (note: first nav link `SAVINGS CALCULATOR` / button selector in script clicked `<button>` — hover/click mega-menu still requires manual spot-check) |
| **Mobile Drawer (390px)** | Click `Open navigation menu`, verify `Close navigation menu` appears | **PASS** | `mobileDrawerOpen: true` |
| **Charging Calculator** | Render & formula output on `/charging/calculator` | **PASS** | `chargingCalculator: true` + unit test pass |
| **Charging Locator** | Click `90s Swap` filter button on `/charging/locator` | **PASS** | `chargingLocatorFilter: true` (demo data) |
| **Account Login Simulation** | Submit empty OTP → error shown; enter `4096` → redirects to `/account` | **PASS** (Prototype) | `loginBadOtpError: true`, `loginRedirectToAccount: true` |
| **Form APIs (8 endpoints)** | Bad payload → `400`, valid payload → `200` (`prototypeMode: true`) | **PASS** (Prototype) | Verified live in `scratch/verify_apis.mjs` |
