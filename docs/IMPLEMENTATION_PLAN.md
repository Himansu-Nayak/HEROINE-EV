# HEROINE-EV — IMPLEMENTATION PLAN & ROADMAP (PHASE 0)

**Project:** HEROINE-EV ("Elegance in Motion")  
**Design Source:** Google Stitch Project `3733189280092992706`  
**Target Architecture:** Next.js App Router + React + TypeScript + Tailwind CSS

---

## 1. Proposed Application Directory Structure

```text
c:\Users\himan\OneDrive\Desktop\Heroine-Ev\
├── docs/                           # Audit, design, asset, risk & QA documentation
├── public/
│   ├── images/                     # Vendored Stitch image assets (manifest-mapped)
│   └── favicon.ico / icon.svg      # Brand mark favicon
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root HTML, Google Fonts, global theme & metadata
│   │   ├── globals.css             # Kinetic Telemetry tokens, base styles, phosphor glows
│   │   ├── sitemap.ts              # Dynamic sitemap.xml for all public routes
│   │   ├── robots.ts               # Robots.txt configuration
│   │   ├── (consumer)/             # web_standard App Shell group
│   │   │   ├── layout.tsx          # Announcement bar, Mega-Menu Header, Mobile Drawer, Footer
│   │   │   ├── page.tsx            # / (Homepage)
│   │   │   ├── menu/page.tsx       # /menu (Flagship Experience)
│   │   │   ├── vehicles/           # /vehicles, /vehicles/pulse-s, /vehicles/compare
│   │   │   ├── pricing/page.tsx    # /pricing
│   │   │   ├── accessories/page.tsx# /accessories
│   │   │   ├── test-ride/          # /test-ride, /test-ride/book, /test-ride/pass
│   │   │   ├── dealers/            # /dealers, /dealers/indiranagar
│   │   │   ├── charging/           # /charging, /charging/locator, /charging/calculator
│   │   │   ├── academy/page.tsx    # /academy
│   │   │   ├── ownership/          # /ownership, service/book, service-centres, warranty, roadside, support
│   │   │   ├── technology/page.tsx # /technology
│   │   │   ├── about/page.tsx      # /about (+ sustainability, investors sub-routes)
│   │   │   ├── newsroom/page.tsx   # /newsroom
│   │   │   ├── careers/page.tsx    # /careers
│   │   │   ├── reserve/page.tsx    # /reserve (Vehicle reservation prototype)
│   │   │   └── ...                 # Legal & alias routes (/privacy, /terms, /compliance, /savings-calculator, /compare)
│   │   ├── (dashboard)/            # web_dashboard App Shell group (Aura Portal)
│   │   │   ├── layout.tsx          # Owner Telemetry Top Bar + Left Sidebar + Mobile Nav
│   │   │   └── account/            # /account, /account/garage, bookings, service, documents, settings, login
│   │   └── api/                    # Prototype integration boundary route handlers (validation + structured responses)
│   ├── components/
│   │   ├── layout/                 # Header, MegaMenu, MobileDrawer, Footer, DashboardShell, SearchModal
│   │   ├── ui/                     # Button, Badge, Card, TelemetryMetric, Input, Toggle, Modal, Accordion, ArcGauge
│   │   ├── sections/               # Homepage & reusable editorial/telemetry sections
│   │   └── interactive/            # Calculators, Booking Wizards, Maps, Garage Fleet Command
│   ├── data/                       # Typed Stitch-extracted brand data (vehicles, studios, hubs, faqs, news, roles)
│   ├── lib/                        # Validation schemas, formatters (INR), storage helpers, security headers
│   └── types/                      # Strict TypeScript domain interfaces
└── tests/                          # Automated unit/integration & Playwright visual/responsive checks
```

---

## 2. Controlled Execution Phases

| Phase | Scope | Verification Gate |
|---|---|---|
| **Phase 0** | Forensic Audit (Repo, Stitch 28 screens, 63+3 assets, architecture, risks) | 5 audit docs in `docs/` |
| **Phase 1** | Next.js + TS + Tailwind setup, vendor Stitch images locally, `Kinetic Telemetry` tokens, fonts, UI primitives | `npm run dev`, `tsc --noEmit`, `npm run lint`, `npm run build` pass |
| **Phase 2** | Global Layouts (`web_standard` header + mega-menus + announcement bar + mobile drawer + footer; `web_dashboard` Aura Portal shell) | Keyboard nav, focus rings, mobile/tablet/desktop header & footer check |
| **Phase 3** | Flagship Homepage (`/`) section-by-section matching `217f17e8...` Stitch HTML & `screen_home.png` | Visual side-by-side comparison vs Stitch screenshot |
| **Phase 4** | All 27 remaining Stitch screens + alias/supporting routes organized across Vehicles, Test Ride & Dealers, Charging & Academy, Ownership & Support, Technology, Corporate, and Aura Portal | Every route renders cleanly with zero broken images/links |
| **Phase 5** | Full Interactivity: Search modal, filter tabs, colorway switchers, EMI & ROI sliders, FAQ accordions, accessory bag, warranty claims, roadside triage, support & career forms, cockpit toggles | Input validation, loading/success/error states, zero dead buttons/`#` links |
| **Phase 6** | Test Ride Experience (`/test-ride`, `/test-ride/book`, `/test-ride/pass`, `/dealers*`) | End-to-end validation, duplicate prevention, digital pass generation, backend boundary clearly documented |
| **Phase 7** | Responsive Verification (`320px`–`430px` mobile, `768px`–`1024px` tablet, `1280px`–`1920px` desktop) | Zero horizontal overflow, 44px+ touch targets (64px+ emergency) |
| **Phase 8** | Motion & `prefers-reduced-motion` compliance | Smooth phosphor hovers, CSS transitions, reduced-motion disabled states |
| **Phase 9** | Accessibility Audit (WCAG 2.2 AA) | Semantic landmarks, heading hierarchy, labels, `:focus-visible`, contrast |
| **Phase 10** | Performance Audit | `next/image` optimization, priority hero image, font preloading, clean bundle |
| **Phase 11** | SEO & Metadata | Per-route `<title>` & `<meta>`, Open Graph, `sitemap.ts`, `robots.ts`, favicon |
| **Phase 12** | Security Audit | Security headers in `next.config`, Zod/server validation, zero secrets, `.env` hygiene |
| **Phase 13** | Visual QA Loop & Final Acceptance | Start prod/dev server, capture screenshots, compare against Stitch, fix & re-verify |
