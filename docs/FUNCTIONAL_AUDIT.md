# HEROINE-EV — FUNCTIONAL AUDIT (PHASE 13F)

**Date:** 2026-12-01  
**Methodology:** Static source inspection of interactive components + live API/formula verification. Note: Live DOM click/drag interaction in a browser is **NOT VERIFIED** due to Chrome DevTools unavailability; interactive UI flows with live client-side state transitions that cannot be exercised without a browser are marked `PARTIAL (UI unverified in browser)` or `NOT VERIFIED` where appropriate.

---

## 1. Interactive Feature Matrix

| Feature | Page / Component | Classification | Evidence & Notes |
|---|---|---|---|
| **Header Mega-Menus & Search (Ctrl+K)** | `ConsumerHeader.tsx` | `PARTIAL` | Pathname-derived state & search filter verified in code; live hover/keyboard DOM interaction not verified in browser |
| **Homepage Vehicle Lineup & Colorway Selector** | `HomeInteractiveSections.tsx` | `PARTIAL` | State switches models/colorways in React; visual rendering unverified |
| **Homepage Savings Teaser & FAQ Accordion** | `HomeInteractiveSections.tsx` | `PASS` (formula) / `PARTIAL` (UI) | `calculateCommuteSavings()` verified by `tests/integrity.test.mjs`; accordion DOM toggle unverified in browser |
| **Pulse S Drive Mode & Colorway Viewer** | `/vehicles/pulse-s` | `PARTIAL` | Drive mode simulator & colorway state implemented; visual transition unverified |
| **Vehicle Comparison Matrix** | `/vehicles/compare` | `PASS` (route) / `PARTIAL` (UI) | Route returns HTTP 200; 11-row spec comparison renders from `VEHICLES` |
| **EMI & Pricing Calculator** | `/pricing` | `PASS` (formula) / `PARTIAL` (UI) | `calculateEmi()` verified by `tests/integrity.test.mjs`; slider interaction unverified in browser |
| **Charging Savings Calculator** | `/charging/calculator` | `PASS` (formula) / `PARTIAL` (UI) | `calculateCommuteSavings()` verified by unit tests |
| **SuperGrid Locator & Reserve-Swap** | `/charging/locator` | `PARTIAL` | Interactive demo pin selection & bay hold state; static demo data |
| **Dealer Locator** | `/dealers` | `PARTIAL` | City/filter + pin selection on static map canvas; marked "(Demo Location)" |
| **Test Ride 4-Step Wizard** | `/test-ride/book` | `PASS` (API) / `PARTIAL` (UI) | Calls `POST /api/test-rides` (verified 400/200); generates prototype `passCode` |
| **Digital Boarding Pass** | `/test-ride/pass` | `PARTIAL` | Local state/storage pass display, reschedule/cancel simulation |
| **Reservation Configurator** | `/reserve` | `PASS` (API) / `PARTIAL` (UI) | Zod validation + `POST /api/reservations` verified 400/200; no live payment |
| **Service Booking Form** | `/ownership/service/book` | `PASS` (API) / `PARTIAL` (UI) | `POST /api/service-bookings` verified 400/200 |
| **Warranty Claim Form** | `/ownership/warranty` | `PASS` (API) / `PARTIAL` (UI) | `POST /api/warranty-claims` verified 400/200 |
| **Roadside SOS Form** | `/ownership/roadside` | `PASS` (API) / `PARTIAL` (UI) | `POST /api/roadside` verified 400/200; browser geolocation capture unverified |
| **Support Contact Form** | `/ownership/support` | `PASS` (API) / `PARTIAL` (UI) | `POST /api/support` verified 400/200 |
| **Careers Application Modal** | `/careers` | `PASS` (API) / `PARTIAL` (UI) | `POST /api/careers` verified 400/200 |
| **Footer Newsletter** | `ConsumerFooter.tsx` | `PASS` (API) / `PARTIAL` (UI) | `POST /api/newsletter` verified 400/200 |
| **Aura Portal Login** | `/account/login` | `PARTIAL` (Prototype) | Client-side validation (`email.includes('@')` + `otp.length >= 4`) redirects to `/account`; no real auth session |
| **Aura Cockpit & Garage** | `/account`, `/account/garage` | `PARTIAL` (Demo) | Simulated 4-state lifecycle, battery arc, chassis controls, and local VIN provisioning |

---

## 2. Summary

- **Backend API & Formula Logic:** Verified passing via unit tests and live HTTP requests.
- **Browser-Side DOM & Mobile Interaction:** Requires live Playwright / Chrome DevTools execution to upgrade `PARTIAL` items to `PASS`.
