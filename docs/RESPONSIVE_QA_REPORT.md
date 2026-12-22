# HEROINE-EV — Responsive QA Report (`320px`–`1920px`)

- **Test Matrix:** `11` viewports (`320`, `360`, `375`, `390`, `414`, `430`, `768`, `1024`, `1280`, `1440`, `1920`) × `10` routes (`/`, `/vehicles`, `/vehicles/pulse-s`, `/vehicles/apex-gt`, `/vehicles/veloce-urban`, `/pricing`, `/test-ride/book`, `/reserve`, `/dealers`, `/about`) = **`110` checks**.
- **Defects Found & Fixed at `320px`:**
  1. `BrandLogo.tsx`: Reduced mobile wordmark height from `h-6` to `h-5 sm:h-7` so `320px` header fits without overflow.
  2. `ConsumerFooter.tsx`: Added `flex-wrap` to bottom utility bar.
  3. `HomeInteractiveSections.tsx`: Changed model filter tablist to `flex-wrap max-w-full` and telemetry command strip to `grid-cols-1 sm:grid-cols-3`.
- **Final Result:** `QA11_CHECKED=110 QA11_ISSUES=0`.
