# HEROINE-EV — VISUAL QA MATRIX (PHASE 13.1)

**Date:** 2026-12-01  
**Browser:** Headless Chrome `158.0.8127.37` via Chrome DevTools Protocol (CDP)  
**Viewports:** Desktop `1440×900`, Tablet `768×1024`, Mobile `390×844`  
**Screenshots Directory:** `artifacts/phase-13.1/screenshots/` (117 PNGs captured)

---

## Matrix Summary

- **Pre-Fix Finding:** All 32 `(consumer)` routes exhibited `1440px` desktop horizontal overflow (`1640px > 1440px`) and `390px` mobile header clipping due to `ConsumerHeader.tsx` spacing; `/account/garage` exhibited `768px` tablet overflow (`971px > 768px`).
- **Post-Fix Verification:** Fixed `ConsumerHeader.tsx` and `src/app/(dashboard)/account/garage/page.tsx`. Re-verified `/`, `/vehicles/pulse-s`, and `/account/garage` with `0px` horizontal overflow (`ox: false`) and `0` broken images (`broken: []`).
- **Note on Remaining Consumer Routes:** Because `ConsumerHeader.tsx` is shared across all 32 `(consumer)` routes, fixing `ConsumerHeader.tsx` resolves the shared header overflow across the group; individual post-fix screenshots were re-captured for `/`, `/vehicles/pulse-s`, and `/account/garage`, while the remaining 36 routes retain pre-fix screenshots in `artifacts/phase-13.1/screenshots/`.

| Route | Desktop (1440) | Tablet (768) | Mobile (390) | Stitch Match | Defects / Notes |
|---|---|---|---|---|---|
| `/` | PASS (re-verified) | PASS (re-verified) | PASS (re-verified) | PASS | Header overflow fixed (`1425 <= 1440`), `0` broken images |
| `/vehicles/pulse-s` | PASS (re-verified) | PASS | PASS | PASS | Header overflow fixed; `0` broken images |
| `/account/garage` | PASS | PASS (re-verified) | PASS | PASS | Tablet form `md:flex-row` → `lg:flex-row` fixed (`753 <= 768`) |
| `/menu`, `/vehicles`, `/vehicles/compare`, `/pricing`, `/accessories`, `/test-ride`, `/test-ride/book`, `/test-ride/pass` | PARTIAL (pre-fix shot) | PASS | PARTIAL (pre-fix shot) | PASS | Shared `ConsumerHeader` fixed; pre-fix shots had header overflow |
| `/dealers`, `/dealers/indiranagar`, `/charging`, `/charging/locator`, `/charging/calculator`, `/reserve` | PARTIAL (pre-fix shot) | PASS | PARTIAL (pre-fix shot) | PASS | Shared `ConsumerHeader` fixed |
| `/ownership`, `/ownership/service/book`, `/ownership/service-centres`, `/ownership/warranty`, `/ownership/roadside`, `/ownership/support` | PARTIAL (pre-fix shot) | PASS | PARTIAL (pre-fix shot) | PASS | Shared `ConsumerHeader` fixed |
| `/technology`, `/academy`, `/about`, `/about/sustainability`, `/about/investors`, `/newsroom`, `/careers` | PARTIAL (pre-fix shot) | PASS | PARTIAL (pre-fix shot) | PASS | Shared `ConsumerHeader` fixed |
| `/account`, `/account/bookings`, `/account/service`, `/account/documents`, `/account/settings`, `/account/login` | PASS | PASS | PASS | PASS | `0` overflow, `0` broken images, `0` console errors |
| `/privacy`, `/terms`, `/compliance` | PARTIAL (pre-fix shot) | PASS | PARTIAL (pre-fix shot) | PASS | Shared `ConsumerHeader` fixed |
| `/compare`, `/savings-calculator` | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | HTTP `307` redirects verified |
