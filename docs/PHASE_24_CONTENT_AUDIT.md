# HEROINE-EV — Phase 24: Content Audit

| File | Current Reference | Classification | Phase 24 Action |
| --- | --- | --- | --- |
| `ConsumerHeader.tsx` | `Bengaluru · IN`, `Mumbai · IN`, `Delhi NCR · IN` | User-facing copy / Demo | Replace with Odisha cities (`Bhubaneswar · OD`, `Cuttack · OD`, `Rourkela · OD`, `Sambalpur · OD`, `Berhampur · OD`, `Puri · OD`, `Balasore · OD`) |
| `page.tsx` | `Bengaluru SuperGrid Network Map`, `Indiranagar`, `Koramangala` | User-facing copy / Demo | Update to Odisha EV Charging & Mobility Network (Bhubaneswar, Cuttack, Puri, Rourkela) |
| `charging/locator/page.tsx` | `Simulated Bengaluru corridor...` | Demo content | Replace with Odisha 30-district charging discovery & PIB/Odisha Transport source attribution |
| `pricing/page.tsx` | `Karnataka (Bengaluru)`, `Maharashtra`, `Delhi NCR` | Demo content | Default to `Odisha (All 30 Districts)` |
| `reserve/page.tsx` & `test-ride/book/page.tsx` | `Bengaluru`, `indiranagar` | Demo content | Default to `Bhubaneswar` / `Khordha` with 30-district Odisha selector |
| `dealers/indiranagar/page.tsx` & `e2e_routes.mjs` | `/dealers/indiranagar`, `/dealers/koramangala` | Test fixture / Legacy route | Preserve route HTTP `200` compatibility for E2E while centering `/dealers` on Odisha |
