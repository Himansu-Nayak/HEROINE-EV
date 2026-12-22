# HEROINE-EV Official Brand Asset Integration — QA & Asset Manifest Report

**Date:** 2026-12-07  
**Source Directory:** `E:\Downloads\Heroin EV 141126A-compressed_images\` (`20` approved assets, `0` `_dupes/` or `_discard/` used)  
**Target Asset Library:** `public/assets/{brand,products,specifications,finance}/` + `src/app/icon.png`

---

## 1. Asset Manifest (Original → Public Mapping)

| Original Extracted File | Destination (`public/assets/...`) | Dimensions | Format | Usage | Status |
| --- | --- | --- | --- | --- | --- |
| `logo_heroine_ev_full_page02.png` | `brand/heroine-ev-logo.png` | 204x185 | PNG | Footer brand lockup | Integrated |
| `logo_heroine_ev_wordmark_page01.png` | `brand/heroine-ev-wordmark.png` | 1093x305 | PNG | Header wordmark (`BrandLogo.tsx`) | Integrated |
| `logo_heroine_ev_emblem_page07.png` | `brand/heroine-ev-emblem.png` + `src/app/icon.png` | 255x231 | PNG | Header emblem + Favicon | Integrated |
| `logo_kampa_infra_page09.png` | `brand/kampa-infra-logo.png` | 1086x362 | PNG | Footer parent company lockup | Integrated |
| `logo_kmmpl_page09.jpg` | `brand/kmmpl-logo.jpg` | 255x413 | JPG | Footer group lockup | Integrated |
| `photo_scooter_white_page01.png` | `products/scooter-white-original.png` | 818x758 | PNG | Homepage hero + Pulse S + Gallery | Integrated |
| `photo_models_scooter_page02.jpg` | `products/scooter-models-original.jpg` | 765x1136 | JPG | Homepage Brand Lifestyle section | Integrated |
| `photo_scooter_red_page03.png` | `products/scooter-red-original.png` | 433x506 | PNG | Pulse S Neon Voltage + Gallery | Integrated |
| `photo_scooter_maroon_page04.png` | `products/scooter-maroon-original.png` | 433x563 | PNG | Apex GT Hyper Crimson + Gallery | Integrated |
| `photo_scooter_black_rapid_page05.png` | `products/scooter-black-rapid-original.png` | 408x600 | PNG | Apex GT + Pulse S Stealth + Gallery | Integrated |
| `photo_scooter_white_front_page06.png` | `products/scooter-white-front-original.png` | 374x548 | PNG | Titanium Slate / Graphite + Gallery | Integrated |
| `photo_scooter_white_green_page07.png` | `products/scooter-white-green-original.png` | 444x556 | PNG | Veloce Urban + Gallery | Integrated |
| `icon_specs_strip_page03.png` | `specifications/scooter-specifications-strip.png` | 875x285 | PNG | Homepage + `/vehicles` + `/vehicles/pulse-s` | Integrated |
| `logo_partner_hdfc_page09.jpg` | `finance/hdfc-bank.jpg` | 259x91 | JPG | `/pricing` Financial Partner Network | Integrated |
| `logo_partner_home_credit_page09.jpg` | `finance/home-credit.jpg` | 280x97 | JPG | `/pricing` Financial Partner Network | Integrated |
| `logo_partner_tvs_credit_page09.jpg` | `finance/tvs-credit.jpg` | 306x84 | JPG | `/pricing` Financial Partner Network | Integrated |
| `logo_partner_lazypay_page09.jpg` | `finance/lazypay.jpg` | 306x84 | JPG | `/pricing` Financial Partner Network | Integrated |
| `logo_partner_icici_page09.jpg` | `finance/icici-bank.jpg` | 354x89 | JPG | `/pricing` Financial Partner Network | Integrated |
| `logo_partner_hdb_page09.jpg` | `finance/hdb-financial-services.jpg` | 278x85 | JPG | `/pricing` Financial Partner Network | Integrated |
| `logo_partner_zestmoney_page09.jpg` | `finance/zestmoney.jpg` | 243x80 | JPG | `/pricing` Financial Partner Network | Integrated |

---

## 2. Modified Files

- `src/components/ui/BrandLogo.tsx`
- `src/components/layout/ConsumerFooter.tsx`
- `src/app/icon.png` (replaced `src/app/icon.svg`)
- `src/data/vehicles.ts`
- `src/data/navigation.ts`
- `src/app/(consumer)/page.tsx`
- `src/components/sections/HomeInteractiveSections.tsx`
- `src/app/(consumer)/vehicles/page.tsx`
- `src/app/(consumer)/vehicles/pulse-s/page.tsx`
- `src/app/(consumer)/pricing/page.tsx`
- `src/app/(consumer)/reserve/page.tsx`
- `src/app/(consumer)/test-ride/page.tsx`
- `src/app/(consumer)/test-ride/book/page.tsx`
- `src/components/dealers/DealerDetailClient.tsx`

---

## 3. Automated Verification Results

- **TypeScript (`npx next typegen && npm run typecheck`):** `0` errors.
- **ESLint (`npm run lint`):** `0` errors, `0` warnings.
- **Production Build (`npm run build`):** `68` routes compiled cleanly (including `/icon.png`).
- **Integrity & Unit Tests (`node --test tests/integrity.test.mjs tests/api_client.test.mjs tests/phase17_business_client.test.mjs tests/phase18_admin_client.test.mjs tests/phase19_notification_client.test.mjs`):** `11/11` passed (`0` failed), confirming all local image paths in `src/` exist in `public/`.
- **E2E Route Suite (`node tests/e2e_routes.mjs`):** `51/51` routes returned HTTP `200` with security headers verified.
- **Production HTTP Asset Check (`task-1852`):** `21/21` asset URLs (`20` `/assets/*` + `/icon.png`) returned HTTP `200`, and rendered HTML on `/` and `/pricing` confirmed live asset tags.
- **Browser Screenshot Note:** Automated headless browser screenshot capture was not run in this environment because Chrome remote debugging `DevToolsActivePort` is not active on the host.
