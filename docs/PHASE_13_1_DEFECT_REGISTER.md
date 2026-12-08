# HEROINE-EV — PHASE 13.1 DEFECT REGISTER

**Date:** 2026-12-01

| ID | Priority | Component / File | Description | Status |
|---|---|---|---|---|
| **DEF-01** | **P1** | `src/components/layout/ConsumerHeader.tsx` | Desktop `1440px` horizontal overflow (`1640px > 1440px`), clipping `BOOK TEST RIDE` & `RESERVE` | **FIXED & VERIFIED** (`1425 <= 1440`, `ox: false`) |
| **DEF-02** | **P2** | `src/components/layout/ConsumerHeader.tsx` | Mobile `390px` header right-edge clipping of menu icon | **FIXED & VERIFIED** (`390 === 390`, `ox: false`) |
| **DEF-03** | **P2** | `src/app/(dashboard)/account/garage/page.tsx` | Tablet `768px` horizontal overflow (`971px > 768px`) in VIN provisioning form | **FIXED & VERIFIED** (`753 <= 768`, `ox: false`) |
| **DEF-04** | **P1 (Sec)** | `package.json` / `src/lib/validation.ts` | `zod < 4.6.6` High severity advisory (`GHSA-mrhx-c7xc-m3w5`) | **FIXED & VERIFIED** (`zod@^4.6.7`, `0` vulns) |
| **DEF-05** | **P3 (Perf)** | `public/images/bespoke/*.png`, `next.config.ts` | 3 bespoke PNGs ~645 KB each with `unoptimized: true` | **OPEN** (Phase 14 / optimization) |
| **DEF-06** | **P0 (Prod)** | Backend / Auth / DB | Prototype APIs, no PostgreSQL persistence, no OAuth, no rate limiting, no payment gateway | **OPEN** (Phase 14 scope) |
