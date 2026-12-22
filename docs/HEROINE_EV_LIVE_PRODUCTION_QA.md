# HEROINE-EV — Live Production QA Report (Gates 6.7–6.8)

**Date / Time:** 2026-12-07T15:37–15:40 UTC  
**Target:** `https://heroineev.com`  
**Release:** `v1.0.0-rc1` (`a4871390ecfba1ba57dd16a7f5c29af4db4820e3`)

## 1. Live HTTPS Route & API Checks (`17/17` Routes + `3/3` APIs Passed)

- **Frontend Routes (`200 OK`):** `/`, `/vehicles`, `/vehicles/pulse-s`, `/pricing`, `/test-ride`, `/test-ride/book`, `/reserve`, `/dealers/indiranagar`, `/dealers`, `/about`, `/charging`, `/contact/inquiry`, `/account/login`, `/admin`, `/icon.png`, `/robots.txt`, `/sitemap.xml`.
- **Backend APIs (`200 OK`):** `/api/v1/vehicles`, `/api/v1/dealers`, `/api/v1/dealers/indiranagar`.
- **Private / Non-Public Paths (`404`):** `/actuator/health`, `/.env`.
- **Robots & Sitemap:** `https://heroineev.com/robots.txt` references `Sitemap: https://heroineev.com/sitemap.xml`; `sitemap.xml` uses canonical `https://heroineev.com`.

## 2. Headless Chrome CDP Visual & Accessibility QA (`72/72` Passed)

- **Routes Audited (9):** `/`, `/vehicles`, `/vehicles/pulse-s`, `/pricing`, `/test-ride/book`, `/reserve`, `/dealers`, `/contact/inquiry`, `/about`.
- **Viewports Audited (8):** `360px`, `390px`, `430px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`.
- **Result:** `LIVE_CHECKED=72 LIVE_ISSUES=0` (zero horizontal overflow, zero broken images, zero console errors, zero failed network requests, `<main>`, `lang`, and `<title>` verified on all 72 checks).
- **Screenshots Inspected:** `live_home_1440.png`, `live_home_390.png`, `live_dealers_1440.png` (live PostgreSQL dealer data verified), `live_pulse_s_1440.png`, `live_reserve_1440.png`.
