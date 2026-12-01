# HEROINE-EV — DESIGN INVENTORY (PHASE 0)

**Source:** Google Stitch Project `3733189280092992706`  
**Total Production Screens:** 28 (`web_standard`: 26, `web_dashboard`: 2)  
**Design System:** `Kinetic Telemetry` (`assets/41c42938ec2d423ab9c309a79538bd89`)

---

## 1. Complete 28-Screen Inventory & Route Map

| # | Stitch Screen ID | Stitch Title | Screenshot Size | Shell | Canonical Route | Key Sections (H1 / H2) & Interactive Scope |
|---|---|---|---|---|---|---|
| 1 | `217f17e8b4144148bc986aefc2ba6881` | Official Flagship Homepage | 2804×12852 | `web_standard` | `/` | Hero + HUD Telemetry Strip, Lineup Showcase (model filter tabs, colorway swatches), HyperDrive™ Battery Deep-Dive, Live Savings Teaser Slider, SuperGrid™ Map Teaser, HEROINE OS 4.0 Cockpit SVG Mockup + quick commands, Dealer Discovery Search, Press Quotes & FAQ Accordion |
| 2 | `f4fc29ec7b894f6aa2d00c21620194fd` | Flagship Desktop Experience & Mega-Menu | 2560×14168 | `web_standard` | `/menu` | Dismissible OTA announcement bar, Mega-Menu Header (`Vehicles`, `Technology`, `Charging`, `Experience`, `Ownership`), editorial showcase sections |
| 3 | `021bcd5b250d4e4294e5d77777f284b4` | Vehicle Catalogue & Discovery | 2560×6334 | `web_standard` | `/vehicles` | "Find Your Kind of Electric", category/spec filters, Pulse S / Apex GT / Veloce Urban cards, comparison prompt |
| 4 | `cc55453c9f7c495caedfbb1ae7a8dfd6` | Pulse S Vehicle Detail Page | 2560×9126 | `web_standard` | `/vehicles/pulse-s` | Hero specs, aerodynamic narrative, interactive color visualizer, HyperDrive™ dual-bay architecture, full technical specifications matrix |
| 5 | `723f379c69c6423494cd4ce99bfba6fd` | Vehicle Comparison Matrix | 2560×5936 | `web_standard` | `/vehicles/compare` | Side-by-side model selector (`Pulse S`, `Apex GT`, `Veloce Urban`), diff highlighting, performance/battery/charging/smart feature matrix |
| 6 | `46bdb1f628f14155b6010406e4edef06` | Pricing, Offers & EMI Calculator | 2560×5836 | `web_standard` | `/pricing` | 2025 lineup allocation cards, state subsidy & variant selector, interactive EMI calculator sliders (down payment, tenure, interest), current offers |
| 7 | `49e41c971d594f32bbeb931db5c8bb6a` | Accessories Ecosystem | 2560×5168 | `web_standard` | `/accessories` | Home Dock Pro Wallbox, Carbon-Fiber Modular Helmet, Touring Top Box, Smart NFC Key Fob, Ergonomic Gel Seat, category filters & configurator drawer/bag |
| 8 | `4395c1dda0ca44ee81a7c30efc827f05` | Test Ride Experience & Fleet Discovery | 2560×8690 | `web_standard` | `/test-ride` | Fleet trial chassis showcase, Sensory Audit breakdown, 4-Step Cockpit Journey, Experience Studio preview |
| 9 | `a2008118e5964f78826fc45ebbad1cd5` | Multi-Step Test Ride Booking & Slot Selector | 2560×5010 | `web_standard` | `/test-ride/book` | Multi-step booking wizard (Model/Variant → City/Studio or Doorstep → Date & Time Slot → Rider Verification/Consent → Confirmation & Pass generation) |
| 10 | `fab013e5a2f04350bb84c0bc2cd9c620` | Manage Test Ride & Digital Pass | 2560×5754 | `web_standard` | `/test-ride/pass` | 45-Minute Dynamic Trial digital pass (`#APX-GT-772` / QR pass), reschedule/cancel actions, mandatory ride requirements |
| 11 | `bbe3d8e7bae04d7cad0e08623851d921` | Dealership Locator & Interactive Studio Map | 2576×4112 | `web_standard` | `/dealers` | Search by city/PIN, hub filters, interactive studio map pins, Indiranagar & regional studio cards |
| 12 | `f3446670308d40a89b9f72489c309f32` | Flagship Studio Profile & Amenities | 2560×9518 | `web_standard` | `/dealers/indiranagar` | Indiranagar flagship profile, In-Studio Available Fleet, Hub Amenities & Certified Services, Operating Timings & Staff, Direct Slot Reservation |
| 13 | `56c8b5a4a5554deda8be198d22d244a6` | Charging Ecosystem & Decentralized Power | 2628×10134 | `web_standard` | `/charging` | Tailored charging (Home Dock Pro + SuperGrid 90s swap), dual HyperDrive™ cells, savings teaser, FAQ |
| 14 | `049340e1c3da4c05b76252b996f09ace` | Charging Station Locator & Interactive SuperGrid Map | 2586×3534 | `web_standard` | `/charging/locator` | Split-screen Bengaluru demo SuperGrid hub markers (Indiranagar, Koramangala, Whitefield, Jayanagar), live bay/swap filters |
| 15 | `814db761feb245a8ab5f93e0d154dc80` | Charging & Energy Cost Calculator | 2586×9014 | `web_standard` | `/charging/calculator` | Precision Charging & ROI simulator, sliders for daily km, petrol price, electricity tariff, ICE vs EV annual/3-year delta & CO₂ offset |
| 16 | `44c80c8caa444a989ca308aa28c2e277` | Electric Mobility Knowledge Centre & Academy | 2630×12770 | `web_standard` | `/academy` | Machine architecture breakdown, deep-dive research reports, interactive EV Glossary Matrix, Academy FAQ |
| 17 | `47396ef36c894c26a362c5e4db67f433` | Ownership & After-Sales Hub | 2816×5200 | `web_standard` | `/ownership` | Engineered Care & Support cards linking to Service, Centres, Warranty, Roadside, Support, and Future-Ready Owner Dashboard |
| 18 | `7c71ece361e948caabb6eefcb33a9c29` | Service & Maintenance Booking | 2770×9418 | `web_standard` | `/ownership/service/book` | 6-step service wizard (Vehicle → Service Requirement → Service Centre / Doorstep Van → Date & Time Slot → Customer Details → Confirm) + Maintenance Schedule |
| 19 | `8cc125c74f2f4d8ca8af21d64568e562` | Service Centre Locator & Map | 2770×3842 | `web_standard` | `/ownership/service-centres` | Demo service hub map & filterable list (`DEMO // SAMPLE LOCATION` clearly labeled) |
| 20 | `258332f64c7a4d5785955609d82086fa` | Warranty & Claims Portal | 2770×7186 | `web_standard` | `/ownership/warranty` | Warranty categories, interactive 8-step claim submission workflow, live claim status timeline |
| 21 | `414348fa35404bcca851ea388831a707` | Roadside Assistance & Emergency Support | 2770×7892 | `web_standard` | `/ownership/roadside` | High-contrast 64px+ emergency dispatch UI, optional GPS coordinate capture, incident triage form, live assistance status timeline |
| 22 | `921a449e8eca427b93b04ccc408557d8` | Owner Support Centre & Resources | 2770×6442 | `web_standard` | `/ownership/support` | Searchable support topics, Contact/Complaint/Feedback submission hub, Digital Resource Centre downloads |
| 23 | `deeb3d0c00ff48e8879832fb62bbc287` | Connected Technology & Mobile App Ecosystem | 2560×14346 | `web_standard` | `/technology` | Synapse OS 4.0 living machine telemetry, mobile app preview, data sovereignty matrix, 4-step onboarding, Tech FAQ |
| 24 | `da4c2ca65fbd4049abe5ac6d2b13db92` | Corporate About & Vision Ecosystem | 2560×11330 | `web_standard` | `/about` | Vision, Operating Tenets, Roadmap & Milestones, Mega-Facility Blueprint, Executive Leadership |
| 25 | `5f799273851f4b1eb2e735fcd812727d` | Official Newsroom & Media Dispatches | 2560×9904 | `web_standard` | `/newsroom` | Featured SuperGrid dispatch, filterable press releases, global press reviews, Media Asset Kit, Summits & Keynotes |
| 26 | `a131363b68e24c43a903cda6af853d59` | Careers, Culture & Talent Hub | 2560×9086 | `web_standard` | `/careers` | Engineering culture, filterable open roles, interactive role application form, 4-Step Technical Blueprint |
| 27 | `475f4fb614f744d38aad5400aafb0f6d` | Customer Account Overview & Telemetry Dashboard | 2560×4496 | `web_dashboard` | `/account` | Aura Portal sidebar + top chassis bar, Adaptive Lifecycle State Switcher (States B/C/D/E), Pulse S remote flight deck (Lock/Trunk/Sentry/Pre-Condition), SoC arc SVG gauge, subsystem telemetry |
| 28 | `4bf9cf88e169488b846e2108d22977bf` | Digital Garage & Connected Fleet Telemetry | 2560×6426 | `web_dashboard` | `/account/garage` | Multi-vehicle fleet command (`Pulse S`, `Veloce Urban`), Saved Vehicles & Shortlist, Cryptographic VIN Vehicle Provisioning form |

---

## 2. Route Aliases & Supporting Links Discovered in Stitch HTML

To guarantee zero broken links (`href="#"`) across all header, mega-menu, sidebar, and footer links:

- **Alias Redirects / Shared Views:**
  - `/savings-calculator` → renders/redirects to `/charging/calculator`
  - `/compare` → renders/redirects to `/vehicles/compare`
  - `/vehicles/pricing` & `/offers` → `/pricing`
  - `/experience` → `/test-ride`
  - `/book-test-ride` → `/test-ride/book`
  - `/manage-booking` → `/test-ride/pass`
  - `/dealer-locator` → `/dealers`
  - `/dealer-profile` → `/dealers/indiranagar`
  - `/charging-home`, `/charging-public` → `/charging` (with section hash)
  - `/charging-locator` → `/charging/locator`
  - `/charging-calculator` → `/charging/calculator`
  - `/electric-mobility` → `/academy`
  - `/ownership/roadside-assistance` → `/ownership/roadside`
  - `/ownership/maintenance`, `/ownership/vehicle-care`, `/ownership/resources` → `/ownership/service/book` / `/ownership/support`
  - `/telemetry-app` → `/technology`
- **Supporting Utility / Portal Sub-Routes (styled in `Kinetic Telemetry`):**
  - `/reserve` (`reserve-order`) — Vehicle reservation & configuration checkout flow (prototype boundary clearly marked)
  - `/account/bookings`, `/account/service`, `/account/documents`, `/account/settings`, `/account/login` — Aura Portal dashboard sub-views + authentication prototype
  - `/about/sustainability`, `/about/investors`, `/about/media-kit`, `/contact`, `/privacy`, `/terms`, `/compliance` — Corporate & Legal placeholder pages clearly labeled per Section 19 (Content Integrity).

---

## 3. Responsive Scope Audit

- **Stitch Reference Viewport:** Desktop (`1280px` / `@2x` `2560px–2816px`).
- **Missing Breakpoints in Stitch:** Dedicated mobile (`320px–430px`) and tablet (`768px–1024px`) screenshots are not separately authored in Stitch; however, the `Kinetic Telemetry` design system specifies exact 12-col (`margin: 4rem`, `gutter: 1.5rem`), 8-col (`margin: 2rem`, `gutter: 1.25rem`), and 4-col (`margin: 1.25rem`, `gutter: 1rem`) rules, and Stitch HTML includes `sm:`, `md:`, `lg:`, `xl:` responsive classes. All breakpoints (`320px` through `1920px`) will be verified in Phase 7 & Phase 13.
