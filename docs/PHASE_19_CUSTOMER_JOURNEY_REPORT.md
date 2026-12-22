# HEROINE-EV — Phase 19: Customer Journey Validation Report

| # | Journey | Validation & API Behaviour | Persistence & Duplicate Protection | Status |
| --- | --- | --- | --- | --- |
| 1 | Homepage → Product discovery | `/`, `/vehicles`, filter tabs, colorway switchers | Static catalog + live `/api/v1/vehicles` | **PASS** |
| 2 | Product discovery → Model details | `/vehicles/pulse-s`, `/vehicles/apex-gt`, `/vehicles/veloce-urban` | Dedicated pages, Schema.org `Product` | **PASS** |
| 3 | Product details → Test ride | Deep links `/test-ride/book?model=...` | Pre-selects model cleanly | **PASS** |
| 4 | Test ride form submission | `POST /api/v1/test-rides`, rate limit `10/60s`, future date check | `test_ride_bookings` + `409 Conflict` duplicate guard | **PASS** |
| 5 | Dealer discovery | `/dealers`, `/dealers/[slug]`, `GET /api/v1/dealers` | Live PostgreSQL `dealers` table | **PASS** |
| 6 | Savings calculation | `/savings-calculator` | Deterministic client-side formula | **PASS** |
| 7 | Finance enquiry | `/pricing` EMI estimator + `/contact/inquiry` | Persists via `/api/v1/inquiries` | **PASS** |
| 8 | Contact enquiry | `POST /api/v1/inquiries` | `crm_leads` + `INQUIRY_RECEIVED` event | **PASS** |
| 9 | Reservation journey | `POST /api/v1/reservations` | `reservations` (`HELD`, 72h expiry) + `409 Conflict` duplicate guard | **PASS (Non-Payment HELD)** |
| 10 | Mobile conversion (`320px`–`430px`) | 11-viewport CDP QA | `0` horizontal overflow, `0` console errors | **PASS** |
