# Phase 49.0 — Design Transformation

- **Date:** 2026-12-19
- **Branch:** `feat/phase49-odisha-wide-brand-transformation`
- **Design system:** Preserved HEROINE-EV dark premium system — palette `#111111`, `#0E0E0E`, `#FFFFFF`, Heroine Pink `#F04491`, Electric Green `#16A66A`; typography Space Grotesk (display), Inter (body/UI), JetBrains Mono (telemetry/labels).
- **Scope:** Odisha-wide UX/UI repositioning, honest network-discovery redesign, responsive/a11y preservation, SEO/metadata upgrade, and removal of fabricated visuals/pins.

## 1. Transformation Goals

1. Make Odisha the unmistakable brand frame on every customer-facing surface.
2. Replace fabricated live-network displays with transparent, source-qualified discovery states.
3. Preserve the existing design language, motion system, component library, and all interactive functionality.
4. Maintain WCAG 2.2 AA-target accessibility and responsive behaviour from 360px to 1920px.
5. Avoid new dependencies/assets/network calls; reuse existing tokens and components.

## 2. Surface-by-Surface Design Changes

### Homepage (`src/app/(consumer)/page.tsx`)

- **Hero:** state-first headline `ODISHA. POWERED BY ELECTRIC.` + network line `400+ EV Stations. One Growing Electric Mobility Network.`; kept the original scooter showcase frame and HUD telemetry strip (published vehicle specs).
- **Beacon strip:** `ODISHA-WIDE ELECTRIC MOBILITY` + `30 DISTRICTS · DIGITAL COVERAGE LIVE` + reported statewide count with `PIB 16 DEC 2025` citation.
- **Qualification:** PIB qualifier disclaimer placed directly below CTAs to prevent claim ambiguity.
- **Removed:** fabricated metrics, press endorsement logos, fake station pins.
- **Network section:** replaced implied live network map with an explicitly illustrative map background (“no station pins displayed”), source card, `0 VERIFIED` HEROINE-EV network card, roadside request card, and CTA links to Odisha discovery/coverage.
- **Transparency cards:** 3-column summary — Reported Statewide (606), HEROINE-EV Verified Network (0), Digital Coverage (30 districts) with distinct source/verification footnote labels.
- **Brand continuity:** retained `Precision in Motion` and `HyperDrive` phrases required by existing route-E2E assertions.
- **Interaction components (`HomeInteractiveSections.tsx`):** cockpit card relabelled as `COCKPIT PREVIEW · ILLUSTRATIVE` / `NOT LIVE VEHICLE DATA`; dealer banner search re-themed to Odisha city/PIN (`Bhubaneswar or 751001`) with `Search Odisha Network`; FAQ rewritten with cautious language.

### Charging Discovery (`src/app/(consumer)/charging/locator/page.tsx`)

- Rebuilt from a demo hub/swap-reservation screen into **Odisha EV Charging Discovery**:
  - Source-qualified intro with 606 / 165 / 441 and explicit no-pins/verification-pending statement.
  - 4 summary cards: Reported Statewide (606), Fast/Slow split (165/441), HEROINE-EV Verified (0), Live OCPP Telemetry (Pending).
  - Searchable/filterable 30-district discovery list (`ALL`, Coastal, Central, Northern, Southern, Western) using existing chip/button styles and `aria-pressed`.
  - Right panel uses existing map illustration as a background with explicit “Honest missing-data state” + “No map pins displayed” explanatory cards.
  - Selected-district footer with Enquire / Calculator / 30-District Coverage links and PIB source link.
  - Empty search state with reset button and clear Odisha district hint.
  - Added metadata layout (`layout.tsx`) with canonical `/charging/locator`.

### Charging Coverage (`/charging/coverage`)

- Added 3 summary cards (606 reported, 0 HEROINE-EV verified, 30 digital districts) and shared disclosure footer.
- Added metadata layout (`layout.tsx`) with canonical `/charging/coverage`.

### Dealers / Network Registry (`/dealers`, `/dealers/indiranagar`, `DealerDetailClient`)

- Removed hard-coded coordinates (`STUDIO_COORDS`), Bengaluru/Mumbai/Delhi copy, and fake map pins.
- Kept API-driven fetch/filter/retry/error/empty states fully intact; registry entries display verification-pending labels.
- Honest empty state: “No verified Odisha network locations are published yet” with test-ride/inquiry CTAs.
- Right panel uses architectural image backdrop with explicit “No map pins displayed” notice.
- Added metadata layout (`layout.tsx`) with canonical `/dealers`.
- `DealerDetailClient` copy renamed studio → registry entry/network entry with verification-pending labels; preserved detail data rendering and inquiry/test-ride links.
- Legacy `/dealers/indiranagar` route retains HTTP 200 compatibility with neutral verification-pending metadata; excluded from sitemap.

### Test Ride (`/test-ride`, `/test-ride/book`)

- Replaced `Demo Studio Network` section with honest “Verified Locations Pending Publication” state driven by empty `EXPERIENCE_STUDIOS`, with CTA fallback to online request/inquiry.
- Book form defaults now Odisha-appropriate (`Bhubaneswar`, no forced Indiranagar slug); fallback label `Odisha Test Ride Concierge (Location Confirmed After Enquiry)`.
- Preserved all form fields, validation, API submission, and states.

### Ownership / Service / Roadside

- Ownership hub pillars updated to honest online request, Odisha service network status, verification-pending service centre, roadside triage, support, and Owner Portal cards.
- Service centre locator labels sample/placeholder desk as verification pending / not a physical centre.
- Service booking step renamed to `Service Desk (Centre Assigned After Enquiry)` with Odisha registration example `OD 02 EV 1234`-style placeholder.
- Roadside request placeholder uses Odisha city/landmark guidance; helpline label `Odisha Assistance Desk — Coverage Confirmed After Triage`; vehicle registration example `OD 02 AB 1234`.
- Roadside/service/warranty forms and API paths untouched.

### Navigation, Header, Footer & Menu

- `navigation.ts`: mega-menu and search index rewritten to Odisha network/charging/ownership/editorial language; retained all route targets including compatibility routes.
- `ConsumerHeader`: Odisha announcement bar, Odisha network search placeholder, `Owner Portal` labels.
- `ConsumerFooter`: Odisha updates newsletter copy, legal entity footer, Odisha disclosure paragraph, `Odisha · EN`, Odisha network link labels.
- `menu/page.tsx`: editorial grid cards rewritten (Odisha test rides, service/warranty/roadside, Odisha newsroom/careers); removed Indiranagar/45-minute/24-7-SOS/SuperGrid claims.

### Account / Owner Area & Admin Customer Copy

- Replaced legacy `Aura` naming with `Owner Portal` / `Owner Cockpit` / `HEROINE Secure Access` across AuthGuard, DashboardShell, account login/settings/bookings/service/documents/overview, ownership/technology CTAs.
- Garage registrations changed to Odisha `OD` format; demo wording clarified as preview/illustrative (`Preview Garage`, `Local Preview Provisioning`, `Illustrative Preview // Not Live Vehicle Data`).
- Roadside/contact placeholders updated to Odisha; admin dealer slug placeholder changed to `bhubaneswar-patrapada`.
- All auth/session/RBAC/dashboard routes and behaviours unchanged.

### Charging & Vehicle Pages

- `charging/page.tsx`: hero/positioning updated to Odisha; three charging pathway cards rewritten (Home Docking, Statewide Charging Discovery, Reported Public Stations) replacing SuperGrid/swap/48-corridor claims.
- `vehicles/pulse-s/page.tsx`, `vehicles/apex-gt/page.tsx`, `VehicleModelDetailClient.tsx`: removed `SuperGrid™ 90s Swap` dependent copy; replaced with removable HyperDrive™ pack/home docking/Odisha discovery wording.
- Removed unverified “SuperGrid swap credits” claim in pricing page (replaced with future benefit package wording, no verified credits claimed).

### Legal / Editorial

- Terms copy updated to reference Odisha network disclosure and PIB caveat; privacy remains explicit placeholder.
- Newsroom/investors copy cleaned to Odisha network verification language.

## 3. Design System & Accessibility Measures

- **Tokens:** no new colors/fonts; all new sections use existing Tailwind token classes (`bg-surface-dark`, `text-primary`, `border-surface-border`, `font-headline-sm`, `font-label-data`, etc.).
- **Accessibility semantics:** `aria-pressed` on filter/toggle buttons, `role="group"` with `aria-label` on filter groups, `role="status"` loading state, `role="alert"` error state, `sr-only` labels on search inputs, semantic `h1`/`h2`/`h3` hierarchy on redesigned pages.
- **Keyboard:** interactive registry cards keep Enter/Space handling; all links/buttons remain native elements; visible focus styles preserved through existing global focus styling.
- **Motion:** redesigned surfaces rely on existing motion components with `MotionProvider`; QA includes reduced-motion rendering check. No new motion added to the discovery map.
- **Responsive:** layouts use existing 1/2/3/12-column responsive grids; QA matrix covers 360, 390, 430, 768, 1280, 1440, 1920 px widths.
- **Images:** existing optimized/static images reused; hero scooter uses explicit width/height attributes; decorative overlays hidden via `aria-hidden` where appropriate.
- **SEO/metadata:** `layout.tsx` now `lang="en-IN"`, Odisha title template, Odisha description/OG/Twitter/keywords, and Organization/WebSite JSON-LD. Homepage/locator/coverage/dealers have explicit canonical metadata. Vehicle pages already emit Product JSON-LD (existing).
- **Sitemap/robots:** sitemap updated to 2026-12-19, adds `/charging/coverage`, removes `/dealers/indiranagar`; robots disallows `/account/` and `/api/` and links sitemap.

## 4. Design Decisions & Trade-offs

| Decision | Rationale |
|---|---|
| Keep map illustration without pins | Preserves visual richness while avoiding fabricated geolocation data. |
| Keep `Precision in Motion` / `HyperDrive` strings | Existing E2E assertions and brand equity; compatible with Odisha-first hero. |
| Show `0 verified` prominently | Transparency builds trust and avoids implying ownership of PIB-reported stations. |
| Keep legacy `/dealers/indiranagar` route HTTP 200 | Backward-compatible routing; no sitemap promotion; labelled verification pending. |
| Avoid new images/fonts/dependencies | Preserves performance budget and design consistency. |
| Keep dashboards labelled illustrative/demo | Real telematics/OCPP integration is not present; explicit labelling prevents misleading claims. |

## 5. Visual QA Coverage (final results in `PHASE_49_0_FINAL_QA_REPORT.md`)

- Full-page screenshots captured for homepage, charging locator, charging coverage, dealers registry, and test-ride booking at desktop 1440×900 and mobile 390×844; additional breakpoints (360, 390, 430, 768, 1024, 1440, 1920) checked programmatically across all 43 routes for overflow, broken images, console/page errors, and brand copy (zero overflow, zero route errors, zero missing alt).
- Automated axe-core WCAG 2.2 AA/best-practice scans executed on all 43 routes at desktop 1440 and mobile 390 (86/86 with 0 violations after final fixes; recorded in `PHASE_49_0_FINAL_QA_REPORT.md`).
- Reduced-motion and first-keyboard-focus smoke checks executed.
