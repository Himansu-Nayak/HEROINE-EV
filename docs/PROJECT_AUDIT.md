# HEROINE-EV — PROJECT FORENSIC AUDIT (PHASE 0)

**Date:** 2026-11-30  
**Workspace:** `c:\Users\himan\OneDrive\Desktop\Heroine-Ev`  
**Design Source:** Google Stitch Project `3733189280092992706` (*HEROINE-EV Mobility Platform*)  
**Audit Status:** Complete

---

## 1. Repository & Environment Inspection

| Dimension | Observed State | Notes |
|---|---|---|
| **Working Directory** | `c:\Users\himan\OneDrive\Desktop\Heroine-Ev` | Completely empty on initial inspection |
| **Git Repository** | Not initialized (`fatal: not a git repository`) | `git version 2.55.0.windows.2` installed |
| **Branches / Commits** | None (0 commits) | Initialize clean `main` repo in Phase 1 (without force-push or unauthorized remote ops) |
| **Existing Source Code** | None | No existing framework, routes, components, APIs, or database files |
| **Node.js Runtime** | `v25.9.0` | Installed and active |
| **Package Manager** | `npm` `11.12.1` (`npx` `11.12.1`) | `pnpm` is not installed; use `npm` consistently |
| **Uncommitted / Secrets** | None | Clean slate; `.gitignore` and `.env.example` will be configured in Phase 1 |

---

## 2. Design Source Accessibility & Scope

Direct programmatic inspection via the Google Stitch MCP server succeeded for project `projects/3733189280092992706`:

- **Project Title:** `HEROINE-EV Mobility Platform`
- **Design Theme:** `Kinetic Telemetry` (`assets/41c42938ec2d423ab9c309a79538bd89`)
- **Color Mode:** `DARK` (`#0B0B0B` / `#0E0E0E` / `#111111` / `#131313` / `#161616`)
- **Primary Brand Accents:** Kinetic Electric Green (`#16A66A` / `#60DD9C`) & Heroine Pink (`#F04491` / `#B40464` / `#FFB0CA`)
- **Typography:** `Space Grotesk` (Display / Headlines / Telemetry Labels), `Geist` (Body Copy), `JetBrains Mono` (Monospace Telemetry / Hash Readouts)
- **Icons:** `Material Symbols Outlined`
- **Total Stitch Items:** 34 entries:
  - **28 Production UI Screens** (`screenType: DESIGN`, full HTML + Tailwind config + screenshot PNGs)
  - **3 Dedicated Brand Photography Assets** (`screenType: IMAGE`, `1376x768` PNGs)
  - **3 Reference Documents** (`screenType: DOCUMENT`: Architecture & Sitemap, Phase 9 Master System Audit & Production Readiness Report, and reference extraction note)

---

## 3. Tech Stack Decision

Per Section 6 of the Master Prompt (empty repository with no existing stack):

- **Framework:** Next.js (App Router) with React 19 & TypeScript (strict mode)
- **Styling:** Tailwind CSS configured with exact `Kinetic Telemetry` design tokens (`colors`, `fontFamily`, `fontSize`, `spacing`, `borderRadius`, phosphor glow utilities)
- **Fonts:** `next/font/google` loading `Space_Grotesk`, `Geist`, and `JetBrains_Mono`, plus `Material Symbols Outlined` stylesheet/font
- **Package Manager:** `npm` (established available runtime)
- **State & Persistence:** React Client state + URL search params + `localStorage` persistence backed by clean Next.js Route Handlers (`/api/test-rides`, `/api/service-bookings`, `/api/warranty-claims`, `/api/roadside`, `/api/newsletter`, `/api/careers`, `/api/support`) acting as explicit prototype integration boundaries (no fake production claims).
- **Testing & QA:** TypeScript (`tsc --noEmit`), ESLint, unit/integration checks, Next.js production build (`npm run build`), and visual screenshot verification across mobile, tablet, and desktop viewports.

---

## 4. Key Forensic Findings

1. **Complete Visual & Copy Authority Exists:** All 28 screens have complete Stitch HTML specifications and high-resolution screenshots. No design invention is needed for any of the 28 primary screens.
2. **Two Distinct App Shells:**
   - `web_standard` (26 screens): Global consumer header + mega-menus + announcement bar (on flagship/catalogue views) + 6-column footer.
   - `web_dashboard` (2 screens: `/account`, `/account/garage`): Fixed owner top telemetry bar + fixed left sidebar (`w-64`, "Aura Portal") + dashboard content area.
3. **Cross-Screen Navigation Consolidation Needed:** Across the 28 Stitch HTML files, `data-path` attributes occasionally use differing slug conventions (e.g., `dealer-locator` vs `dealers`, `vehicles/pricing` vs `pricing`, `compare` vs `vehicles/compare`, `ownership/roadside-assistance` vs `ownership/roadside`, `manage-booking` vs `test-ride/pass`, `book-test-ride` vs `test-ride/book`). All canonical routes and legacy/alias links must resolve cleanly without 404s.
4. **Supporting Sub-Routes Referenced in Menus/Sidebars:** Several `data-path` links point to supporting destinations without standalone Stitch canvases (`/reserve`, `/account/bookings`, `/account/service`, `/account/documents`, `/account/settings`, `/account/login`, `/privacy`, `/terms`, `/compliance`, `/sustainability`, `/investors`, `/media-kit`, `/corporate-contact`, `/telemetry-app`). These will be implemented faithfully using the `Kinetic Telemetry` design system or clean deep-linked sections, with any unverified legal/corporate claims marked clearly as placeholders.
5. **External Image URLs:** All 63 unique images in Stitch HTML are hosted on `https://lh3.googleusercontent.com/aida...`. These must be audited and vendored into `public/images/` (or verified accessible) to ensure zero broken images and optimal `next/image` / static delivery.
