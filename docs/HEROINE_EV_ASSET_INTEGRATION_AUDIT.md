# HEROINE-EV Official Brand Asset Integration — Phase 1 Discovery & Audit

**Date:** 2026-12-07  
**Source Asset Directory:** `E:\Downloads\Heroin EV 141126A-compressed_images\` (`20` approved assets, `5` duplicates in `_dupes/`, `24` discarded in `_discard/`)

---

## 1. Existing Asset & Framework Structure

- **Framework:** Next.js 16.4.6 (App Router) + React 19 + TypeScript + Tailwind CSS v4 (`next.config.ts` has `images: { unoptimized: true }`).
- **Image Component:** `src/components/ui/StitchImage.tsx` resolves `/images/stitch/*` via `src/data/image-manifest.json` and renders `<img>` with `loading="eager" | "lazy"` and `decoding="sync" | "async"`.
- **Brand Logo:** `src/components/ui/BrandLogo.tsx` currently renders a custom inline geometric SVG + text `HEROINE·EV` in `ConsumerHeader.tsx`, `DashboardShell.tsx`, and `AdminShell.tsx`.
- **Favicon:** `src/app/icon.svg` currently serves a custom SVG icon instead of the official H emblem (`logo_heroine_ev_emblem_page07.png`).
- **Footer:** `src/components/layout/ConsumerFooter.tsx` has 5 link columns + Newsletter, with no official brand lockup or Kampa Infra / KMMPL branding.

---

## 2. Existing Scooter & Product Image Usage

- `src/data/vehicles.ts`: `Pulse S`, `Apex GT`, and `Veloce Urban` currently use `/images/stitch/*.jpg` and `/images/bespoke/*.png` for primary images and colorway swatches.
- `src/app/(consumer)/page.tsx`: Homepage hero uses `/images/stitch/02-heroine-pulse-s-hyper-electric-scoot-19dc2a19.jpg`.
- `src/app/(consumer)/vehicles/pulse-s/page.tsx`, `src/app/(consumer)/reserve/page.tsx`, `src/app/(consumer)/test-ride/page.tsx`, `src/app/(consumer)/test-ride/book/page.tsx`, `src/app/(consumer)/pricing/page.tsx`, `src/components/dealers/DealerDetailClient.tsx`: all consume `VEHICLES` from `src/data/vehicles.ts`.
- `src/data/navigation.ts`: Mega-menu vehicle previews reference `VEHICLES` / `/images/stitch/*` & `/images/bespoke/*`.

---

## 3. Missing Original Assets & Components Requiring Updates

1. **Official Asset Library (`public/assets/`):** Not yet created (`brand/`, `products/`, `specifications/`, `finance/`).
2. **Logos & Favicon:** `BrandLogo.tsx`, `ConsumerFooter.tsx`, and `src/app/icon.png` need to use `heroine-ev-logo.png`, `heroine-ev-wordmark.png`, `heroine-ev-emblem.png`, `kampa-infra-logo.png`, and `kmmpl-logo.jpg`.
3. **Original Scooter Photos (7 assets):** Update `src/data/vehicles.ts`, `src/data/navigation.ts`, `src/app/(consumer)/page.tsx` (Hero + Showcase + Lifestyle section with `scooter-models-original.jpg`), and `src/app/(consumer)/vehicles/pulse-s/page.tsx` gallery.
4. **Specifications Graphic:** Integrate `scooter-specifications-strip.png` (`icon_specs_strip_page03.png`) on `src/app/(consumer)/vehicles/page.tsx` and `src/app/(consumer)/vehicles/pulse-s/page.tsx` (without inventing extra specs).
5. **Financial Partner Logos (7 assets):** Integrate `hdfc-bank.jpg`, `home-credit.jpg`, `tvs-credit.jpg`, `lazypay.jpg`, `icici-bank.jpg`, `hdb-financial-services.jpg`, `zestmoney.jpg` on `src/app/(consumer)/pricing/page.tsx` in a balanced responsive grid.

---

## 4. Rendering Risks & Safeguards

- Original scooter cutouts have white backgrounds (`photo_scooter_*`), whereas the site uses a dark `#0E0E0E` / `#111111` Kinetic Telemetry palette. Rendering cutouts on clean crisp-white/light-tinted studio framing cards (`bg-pure-white` or `bg-[#F7F8FA]` with subtle inner padding and `object-contain`) prevents harsh white rectangular edges on dark cards and preserves the original scooter appearance without artificial alteration!
- Transparent PNG logos (`heroine-ev-logo.png`, `heroine-ev-wordmark.png`, `heroine-ev-emblem.png`) must preserve transparency, aspect ratio (`object-contain`), and crisp rendering (`width`/`height` attributes).
- Never overwrite original files in `E:\Downloads\Heroin EV 141126A-compressed_images\`, and never use `_dupes/` or `_discard/`.
