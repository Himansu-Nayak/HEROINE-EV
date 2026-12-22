# HEROINE-EV — PHASE 13.2 LIGHTHOUSE & RUNTIME PERFORMANCE REPORT

**Date:** 2026-12-01  
**Lighthouse Status:** **NOT VERIFIED** (`lighthouse` CLI is not installed in the workspace or global PATH; `where.exe lighthouse` returned not found).

---

## 1. Alternative Runtime Measurement (Chrome `158` CDP Navigation & Paint Timing)

Measured at `1440×900` against `http://localhost:3000`:

| Route | TTFB (ms) | DOMContentLoaded (ms) | Load (ms) | First Paint (ms) | FCP (ms) |
|---|---|---|---|---|---|
| `/` | 154 | 204 | 424 | 408 | 408 |
| `/vehicles` | 256 | 303 | 512 | 412 | 412 |
| `/vehicles/pulse-s` | 204 | 300 | 392 | 364 | 364 |
| `/test-ride/book` | 258 | 361 | 462 | 384 | 384 |
| `/reserve` | 265 | 362 | 510 | 404 | 404 |
| `/charging/locator` | 180 | 236 | 410 | 304 | 304 |
| `/account/login` | 137 | 198 | 351 | 224 | 224 |

- **Unverified Metrics:** `LCP`, `CLS`, `INP`, `TBT`, `Speed Index`, and official Lighthouse category scores (`Performance`, `Accessibility`, `Best Practices`, `SEO`) require running `npx lighthouse http://localhost:3000` in an environment with Lighthouse installed.
