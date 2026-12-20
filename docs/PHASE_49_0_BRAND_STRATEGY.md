# Phase 49.0 — Brand Strategy

- **Date:** 2026-12-19
- **Positioning:** Odisha-wide electric mobility platform, rooted in source-qualified network transparency.
- **Status:** Implemented on branch `feat/phase49-odisha-wide-brand-transformation` (uncommitted, alongside preserved Phase 48.1 work). No deployment performed.

## 1. Brand Repositioning

HEROINE-EV is positioned as an **Odisha-first electric mobility brand** — not a nationwide hyper-network and not the owner of every public charger in the state.

| Element | Phase 49.0 Brand Expression |
|---|---|
| Primary state line | **ODISHA. POWERED BY ELECTRIC.** |
| Network line | **400+ EV Stations. One Growing Electric Mobility Network.** |
| Supporting line | Statewide digital discovery and owner support across all 30 districts of Odisha. |
| Corporate/legal line | Kampa Infra and Renewable Energy Developer Private Limited |
| Brand voice | Clear, grounded, verification-first, locally relevant (Odisha districts, cities, PIN codes, Odia names where applicable). |
| Brand anti-patterns | Fabricated live telemetry, invented press endorsements, fake map pins, unverified “nationwide/SuperGrid/90-second swap” claims, non-Odisha city defaults. |

### Why “400+” and not “606 owned”?

- Government of India PIB release **PRID=2204635 (16 Dec 2025)** reports **606 installed public EV charging stations** across Odisha (165 fast, 441 slow), per the repository’s cited source data.
- 606 qualifies “400+” as an accurate statewide reported threshold.
- Those 606 stations are **independently reported installations**, not a HEROINE-EV asset list. HEROINE-EV does not claim ownership or operation of them.
- HEROINE-EV-owned, operated, partner, planned, and under-development station counts remain **0 verified** until documentary evidence and OCPP telemetry are attached by the owner.

## 2. Messaging Architecture

### Homepage hierarchy

1. **Hero:** `ODISHA. POWERED BY ELECTRIC.` + `400+ EV Stations. One Growing Electric Mobility Network.` + transparent network qualification.
2. **Credibility strip:** Reported statewide (606 / PIB 16 Dec 2025), HEROINE-EV verified network (0 verified / evidence pending), Digital coverage (30 districts / physical presence verification pending).
3. **Product showcase:** Odisha-ready lineup with published specifications and confirmation caveats.
4. **Energy & charging:** Home docking and removable HyperDrive™ packs, plus Odisha discovery CTAs.
5. **Network discovery:** Source-qualified statewide reporting, honest missing-data state for pins/coordinates, links to 30-district coverage.
6. **Owner tools:** HEROINE OS connected preview clearly labelled illustrative; test-ride booking and network search.
7. **Trust layer:** Network transparency cards and revised FAQ.

### Voice principles

| Principle | Do | Don't |
|---|---|---|
| Source first | Cite PIB PRID=2204635 and 16 Dec 2025 wherever 606/400+ is used. | Present reported statewide stations as HEROINE-EV-owned or live. |
| Honest states | Say “verification pending”, “0 verified”, “no fabricated pins”. | Invent pin coordinates, bay counts, uptime, ratings, or testimonials. |
| Odisha-local | Use Odisha districts, cities, PIN examples (`751001`), `OD` registrations, `en-IN`, Odia district names. | Default to Bengaluru/Mumbai/Delhi/Pune or `KA` vehicle examples. |
| Product clarity | Explain removable packs, home docking, published specs with confirmation caveats. | Promise unverified “SuperGrid 90-second” swaps, 48-metro corridors, or guaranteed real-world range. |
| Respectful urgency | Invite test-ride requests and network enquiries with confirmation-after-review language. | Use hype claims like “Decimate Fuel Overhead” or unverified warranty guarantees. |

## 3. Verified Claim Library

Approved customer-facing claims are centralized in `src/data/odisha-network.ts`:

- `ODISHA_NETWORK_BRAND.stateLine` → `ODISHA. POWERED BY ELECTRIC.`
- `ODISHA_NETWORK_BRAND.networkLine` → `400+ EV Stations. One Growing Electric Mobility Network.`
- `ODISHA_VERIFIED_NETWORK.reportedStatewideInstalledStations` → `606`
- `ODISHA_VERIFIED_NETWORK.reportedFastChargers` → `165`
- `ODISHA_VERIFIED_NETWORK.reportedSlowChargers` → `441`
- `ODISHA_VERIFIED_NETWORK.reportedDate` → `2025-12-16`
- `ODISHA_VERIFIED_NETWORK.reportedSourceUrl` → PIB PRID=2204635 URL
- `ODISHA_NETWORK_CLAIMS[0].qualifier` → mandatory qualification that reported stations include independent stations and are not all owned/operated/affiliated with HEROINE-EV.
- `ODISHA_NETWORK_DISCLOSURE` → standard transparency disclosure used in locator, coverage, dealers, footer, and terms.

Any future claim must either be added to this module with evidence metadata or remain explicitly labelled illustrative/verification-pending.

## 4. Visual & Verbal Identity Guardrails

- **Palette preserved:** `#111111`, `#0E0E0E`, `#FFFFFF`, Heroine Pink `#F04491`, Electric Green `#16A66A`.
- **Typography preserved:** Space Grotesk (display/headlines), Inter (body/UI), JetBrains Mono (telemetry/labels).
- **Badge/eyebrow system:** Odisha-focused eyebrows (e.g., `ODISHA-WIDE ELECTRIC MOBILITY`, `ODISHA EV CHARGING DISCOVERY // SOURCE-QUALIFIED`, `ODISHA NETWORK REGISTRY // LIVE API-DRIVEN DIRECTORY`).
- **Brand language replaces legacy terms:** `Aura Portal` → `Owner Portal`; `SuperGrid` customer claims removed/replaced with removable HyperDrive™ pack + Odisha discovery language; `Global · EN` → `Odisha · EN`; legal footer uses full legal entity name.
- **Discovery vs asset language:** “Discover charging across Odisha” / “reported statewide” vs “HEROINE-EV verified network”.
- **Safety valve phrases:** “verification pending”, “documentary and OCPP telemetry confirmation”, “no fabricated map pins”, “location confirmed after enquiry”, “illustrative preview — not live vehicle data”.

## 5. Audience & Channel Application

| Audience | Core message | Primary CTA |
|---|---|---|
| Odisha riders exploring EVs | Electric riding with transparent network context and savings tools. | Book a test ride / Explore vehicles |
| Charging-curious visitors | 400+ stations reported statewide; district discovery without fabricated pins. | Open Odisha charging discovery |
| Prospective owners | Clear ownership, service, warranty, and roadside request workflows with honest confirmation states. | Ownership hub / Submit request |
| Dealers/partners | Registry entries published after verification; API-driven registry preserved. | Submit network inquiry |
| Existing owners | Owner Portal with illustrative cockpit and service/warranty requests. | Owner Portal / Book service |

## 6. What Was Deliberately Not Changed

- No invented Odisha testimonials, ratings, addresses, coordinates, or station counts.
- No claim that HEROINE-EV owns or operates any of the 606 reported stations.
- No silent resolution of the pricing conflict (`PHASE48.1-PRICING-001`); it remains an owner decision.
- No payment gateway activation; gateway remains fail-closed.
- No feature removal: auth/OTP, profiles, catalogue, configurator, reservations, test rides, dealer locator, service/warranty, roadside, dashboards, CRM, notifications, email, payment architecture, and RBAC remain in place.

## 7. Open Brand/Claims Decisions for Owner

1. Verify and live-recheck PIB PRID=2204635 and the Odisha transport EV mapping source; update `verifiedAt` and status once confirmed.
2. Supply documentary evidence for any HEROINE-EV-owned/operated/partner/planned station and verified coordinates before publishing pins or counts.
3. Approve final pricing (including `PHASE48.1-PRICING-001`) and final vehicle specification caveats.
4. Approve legal copy (`terms`, `privacy`) and corporate legal-name usage.
5. Decide whether to add Odisha dealer sender identities to `AUTHORIZED_DEALER_EMAILS` while retaining legacy keys for compatibility.

## 8. Final Closeout Notes

- Removed the remaining customer-facing legacy terms first identified in the brand audit: `Elegance in Motion` (logo/footer alt text, package description), `SuperGrid` / `SUPERGRID` (`ChargingNetworkHub`, `CHARGING_NETWORK_HUBS`, `Charging Network Ops`, `CHARGING NETWORK (ROADMAP)`), and `Synapse` (`HEROINE OS`, `HEROINE OS Cloud`, `OTA HEROINE OS 4.2`, rewritten technology roadmap page, newsroom slug `heroine-os-roadmap-notes`).
- Added source-qualified 400+ / 606 PIB hierarchy to homepage proof strip, charging metadata, locator, coverage, header announcement, and footer disclosure. The `400+` claim appears only with the PIB PRID=2204635 qualification.
- Added route metadata layouts/canonical URLs for previously missing consumer routes and `generateMetadata` (`noindex`) for dynamic dealer registry entries.
- Added a consumer skip link and admin `noindex` metadata for accessibility/SEO hygiene without changing layout behaviour.
- Full executed validation is recorded in `docs/PHASE_49_0_FINAL_QA_REPORT.md`. No production deployment was performed.
