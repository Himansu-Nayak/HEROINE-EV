# HEROINE-EV — PHASE 13.1 PERFORMANCE RETEST (TASK H)

**Date:** 2026-12-01  
**Method:** Chrome `158` CDP `PerformanceNavigationTiming` & `PerformancePaintTiming` against `http://localhost:3000` (dev mode) + `.next` build asset metrics.  
**Note:** Lighthouse CLI scores (`Performance`, `SEO`, `Best Practices`, `LCP`, `CLS`, `INP`) are **NOT VERIFIED** (`lighthouse` not installed).

---

## 1. Measured Runtime Paint & Navigation Timings (Local Dev Server, 1440×900)

| Route | TTFB (ms) | DOMContentLoaded (ms) | Load (ms) | First Paint (ms) | FCP (ms) |
|---|---|---|---|---|---|
| `/` | 154 | 204 | 424 | 408 | 408 |
| `/vehicles` | 256 | 303 | 512 | 412 | 412 |
| `/vehicles/pulse-s` | 204 | 300 | 392 | 364 | 364 |
| `/test-ride/book` | 258 | 361 | 462 | 384 | 384 |
| `/reserve` | 265 | 362 | 510 | 404 | 404 |
| `/charging/locator` | 180 | 236 | 410 | 304 | 304 |
| `/account/login` | 137 | 198 | 351 | 224 | 224 |

## 2. Asset & Bundle Observations
- `public/images/`: `63` files (`4.50 MB`); 3 bespoke PNGs are ~643–647 KB (`unoptimized: true` in `next.config.ts`).
- `.next/static/chunks/`: `34` JS chunks (`1,071.0 KB` uncompressed).
- Fonts: Self-hosted (`geist`, `@fontsource/space-grotesk`, `@fontsource/jetbrains-mono`); `Material Symbols Outlined` loads from Google Fonts CDN.
