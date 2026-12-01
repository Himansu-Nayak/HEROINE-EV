# HEROINE-EV — ASSET & DESIGN SYSTEM INVENTORY (PHASE 0)

**Source:** Google Stitch Project `3733189280092992706`  
**Design System:** `Kinetic Telemetry` (`assets/41c42938ec2d423ab9c309a79538bd89`)

---

## 1. Design System Tokens (`Kinetic Telemetry`)

### Color Palette
- **Ground & Surfaces:**
  - `deep-black`: `#0B0B0B`
  - `surface-container-lowest`: `#0E0E0E`
  - `header-onyx`: `#111111` (Architectural Onyx)
  - `background` / `surface` / `surface-dim`: `#131313`
  - `surface-dark`: `#161616`
  - `surface-container-low`: `#1C1B1B`
  - `surface-container`: `#201F1F`
  - `surface-border`: `#242424`
  - `surface-container-high`: `#2A2A2A`
  - `surface-container-highest` / `surface-variant`: `#353534`
  - `surface-bright`: `#3A3939`
- **Brand Accents:**
  - `primary-container` / `brand-green`: `#16A66A` (Kinetic Electric Green)
  - `primary`: `#60DD9C`
  - `primary-fixed`: `#7EFAB6`
  - `secondary-container` / `brand-pink`: `#F04491` (Heroine Pink; `#B40464` in darker container variants)
  - `secondary`: `#FFB0CA`
- **Text & Borders:**
  - `pure-white`: `#FFFFFF`
  - `on-surface` / `on-background`: `#E5E2E1`
  - `on-surface-variant`: `#BCCABE`
  - `telemetry-muted`: `#7A7A7A`
  - `outline`: `#879489`
  - `outline-variant`: `#3D4A41`
  - `error`: `#FFB4AB`, `error-container`: `#93000A`

### Typography Scale
- **Display / Headings / Labels:** `Space Grotesk` (weights 400, 500, 600, 700)
  - `display-hero`: `5rem` / `5rem` / `700` / `-0.04em` (mobile: `3rem` / `3.25rem` / `-0.03em`)
  - `headline-lg`: `3rem` / `3.5rem` / `600` / `-0.03em` (mobile: `2rem` / `2.5rem` / `-0.02em`)
  - `headline-md`: `2rem` / `2.5rem` / `600` / `-0.02em`
  - `headline-sm`: `1.25rem` / `1.75rem` / `500` / `-0.01em`
  - `label-data`: `0.75rem` / `1rem` / `600` / `0.08em`
  - `badge-pill`: `0.6875rem` / `0.875rem` / `700` / `0.1em`
- **Body:** `Geist` (weights 300, 400, 500, 600) — fallback `Inter`
  - `body-lg`: `1.125rem` / `1.75rem` / `400`
  - `body-md`: `1rem` / `1.5rem` / `400`
  - `body-sm`: `0.875rem` / `1.25rem` / `400` / `0.01em`
- **Monospace Telemetry:** `JetBrains Mono` (VIN, Chassis IDs, security hashes, numeric counters)
- **Icons:** `Material Symbols Outlined`

---

## 2. Bespoke Stitch Image Assets (`screenType: IMAGE`)

| Asset Screen ID | Subject | Dimensions | Local Target Path | Status |
|---|---|---|---|---|
| `bbea03bc2d014208a4218b224a71c686` | HEROINE Pulse S matte cyber-black studio shot | `1376x768` | `public/images/pulse-s-studio.png` | Downloaded to scratch; ready to copy |
| `253ebd5acd834b038900b11ddb816769` | HyperDrive™ Dual Modular Battery Cutaway in Home Dock | `1376x768` | `public/images/battery-cutaway.png` | Downloaded to scratch; ready to copy |
| `8e02ece924a248ee8e92f6a67a323875` | HEROINE Pulse S in dark architectural concrete pavilion | `1376x768` | `public/images/pulse-s-pavilion.png` | Downloaded to scratch; ready to copy |

---

## 3. Screen-Embedded Asset Mapping (63 Unique Stitch URLs)

All 28 Stitch HTML screens reference `https://lh3.googleusercontent.com/...` assets. Below is the categorized inventory (exact URLs indexed in `scratch/stitch/_audit_summary.json`):

| Category | Count | Screens Used In | Local Strategy | Status |
|---|---|---|---|---|
| **Brand Logo Mark** | 1 | 22+ screens (Header/Sidebar) | `public/images/brand-logo.png` | Pending local download |
| **Pulse S Photography** | 5 | `/`, `/menu`, `/vehicles*`, `/pricing`, `/accessories`, `/test-ride*`, `/dealers/indiranagar`, `/account*` | `public/images/vehicles/pulse-s-*.jpg` | Pending local download |
| **Apex GT Photography** | 5 | `/`, `/menu`, `/vehicles*`, `/pricing`, `/accessories`, `/test-ride`, `/dealers/indiranagar` | `public/images/vehicles/apex-gt-*.jpg` | Pending local download |
| **Veloce Urban Photography** | 4 | `/`, `/menu`, `/vehicles*`, `/pricing`, `/accessories`, `/dealers/indiranagar` | `public/images/vehicles/veloce-urban-*.jpg` | Pending local download |
| **Powertrain & Charging** | 7 | `/`, `/menu`, `/vehicles/pulse-s`, `/charging*`, `/academy`, `/test-ride/pass` | `public/images/charging/*.jpg` | Pending local download |
| **Accessories Product Shots** | 5 | `/accessories` | `public/images/accessories/*.jpg` | Pending local download |
| **Maps & Studio Architecture** | 7 | `/`, `/test-ride`, `/dealers*`, `/charging/locator`, `/charging/calculator`, `/ownership/*` | `public/images/locations/*.jpg` | Pending local download |
| **Ownership, Service & Tech** | 6 | `/ownership/*`, `/technology`, `/academy` | `public/images/ownership/*.jpg` | Pending local download |
| **Corporate, Leadership & Newsroom** | 21 | `/about` (13), `/newsroom` (5), `/careers` (2), `/menu` (1) | `public/images/corporate/*.jpg` | Pending local download |
| **SVG Telemetry Gauges & Vectors** | Inline | `/`, `/charging/calculator`, `/technology`, `/account` | Inline React SVG components | Ready |

**Asset Policy:** We will download/vendor every one of the 63 Stitch image URLs into `public/images/` during Phase 1 (with a deterministic manifest mapping original URL → local asset path) so the production app has zero broken external CDN links. Any asset that fails download will be logged in `RISK_REGISTER.md` and mapped to the closest approved Stitch asset from `screenType: IMAGE`.
