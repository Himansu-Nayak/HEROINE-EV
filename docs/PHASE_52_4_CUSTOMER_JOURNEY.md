# HEROINE-EV — Phase 52.4 Customer Journey Acceptance

**Date:** 22 December 2026

| Route / Flow | Build | Functional Status | Notes |
| --- | --- | --- | --- |
| `/` (Homepage) | Static (`○`) | **VERIFIED** | Odisha-wide brand, PIB-qualified 400+/606 stations, KML motion |
| `/about`, `/about/investors`, `/about/sustainability` | Static (`○`) | **VERIFIED** | Odisha copy tightened |
| `/academy`, `/accessories`, `/careers`, `/newsroom`, `/technology` | Static (`○`) | **VERIFIED** | Built cleanly |
| `/vehicles`, `/vehicles/pulse-s`, `/vehicles/apex-gt`, `/vehicles/veloce-urban`, `/vehicles/compare`, `/vehicles/configure`, `/compare`, `/pricing`, `/savings-calculator` | Static (`○`) | **VERIFIED** | Built cleanly |
| `/charging`, `/charging/calculator`, `/charging/coverage`, `/charging/locator` | Static (`○`) | **VERIFIED** | 30 districts, no fabricated coordinates/pins |
| `/dealers`, `/dealers/[slug]` | Static/Dynamic | **VERIFIED** | `/dealers/indiranagar` deleted & excluded from build |
| `/test-ride`, `/test-ride/book`, `/test-ride/pass` | Static (`○`) | **PARTIALLY VERIFIED** | Backend create/lookup verified; live email & real-time slot inventory blocked |
| `/reserve` | Static (`○`) | **PARTIALLY VERIFIED** | Non-payment `HELD` mode; payment gateway blocked |
| `/account/login`, `/account/register`, `/account/verify-email`, `/account/forgot-password`, `/account/reset-password` | Static (`○`) | **PARTIALLY VERIFIED** | Backend session & OTP bridge verified in H2; live email delivery blocked |
| `/account/bookings` | Static (`○`) | **VERIFIED** (code + backend) | View, cancel with inline confirm, reschedule form backed by Spring Boot APIs |
| `/account`, `/account/documents`, `/account/garage`, `/account/service`, `/account/settings` | Static (`○`) | **PARTIALLY VERIFIED** | Build passes; live browser check blocked |
| `/contact/inquiry`, `/ownership/*`, `/privacy`, `/terms`, `/compliance`, `/menu` | Static (`○`) | **VERIFIED** | Built cleanly |
