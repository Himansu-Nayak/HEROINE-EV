# PHASE 40 — REMEDIATION LOG

1. **P40-01 (`TestRideService.java` line 74):** Replaced `findBySlugAndActiveTrue(...)` with `findBySlugAndActiveTrueForUpdate(...)` (`PESSIMISTIC_WRITE`) to prevent concurrent duplicate test-ride race conditions. Added 5-way race test (`Step 12`).
2. **P40-02 (`reserve/page.tsx`, `login/page.tsx`, `contact/inquiry/page.tsx`):** Added semantic `<h1>` inside `<Suspense fallback={...}>` so initial SSR HTML always renders `<h1>`.
3. **P40-03 (`backend/pom.xml`):** Added `jacoco-maven-plugin` `0.8.12` to measure actual backend coverage (`76.12%` instructions, `78.56%` lines, `78.54%` methods, `43.19%` branches across 117 classes).
4. **P40-04 (`tests/phase37_fullstack_e2e.mjs`):** Added `Step 12` (5-way test-ride concurrency) and `Step 13` (cross-customer BOLA/IDOR isolation).
