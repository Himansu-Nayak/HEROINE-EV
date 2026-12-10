# PHASE 35 — PERFORMANCE & SEO REPORT

## 1. Local DOM Load Probe (`next start -p 3139 -H 127.0.0.1`, `domcontentloaded`)
- `/` (cold initial): `5620 ms`
- `/vehicles`: `282 ms`
- `/vehicles/pulse-s`: `329 ms`
- `/reserve`: `318 ms`
- `/account/login`: `206 ms`
- `/contact/inquiry`: `191 ms`
- `/dealers`: `82 ms`

## 2. SEO & Asset Metadata (`src/app/layout.tsx`, `robots.ts`, `sitemap.ts`)
- `metadataBase`, `alternates.canonical`, `openGraph`, `twitter` card, `robots.ts`, `sitemap.ts` present.
- Local `@fontsource` fonts + `geist` npm package avoid blocking font fetches for primary typography.
- **Note:** Full Lighthouse CI scores (`90+` Performance, `95+` Accessibility/SEO) are **NOT VERIFIED** locally (Lighthouse CLI was not executed against production CDN); only local `next start` DOM timings were measured.
