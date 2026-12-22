# HEROINE-EV — Local Integration Test Report (Nginx Host-Header)

**Date:** 2026-12-07  
**Test Target:** `http://127.0.0.1/` with `-H "Host: heroineev.com"` and `-H "Host: www.heroineev.com"`

---

## 1. Route & API Matrix Results

| Endpoint / Route | HTTP Status | Target Upstream |
| --- | --- | --- |
| `/` (`heroineev.com` & `www.heroineev.com`) | `200` | `127.0.0.1:3003` |
| `/vehicles`, `/vehicles/pulse-s`, `/pricing` | `200` | `127.0.0.1:3003` |
| `/test-ride`, `/test-ride/book`, `/reserve` | `200` | `127.0.0.1:3003` |
| `/dealers`, `/dealers/indiranagar` | `200` | `127.0.0.1:3003` |
| `/about`, `/charging`, `/contact/inquiry`, `/account/login`, `/admin` | `200` | `127.0.0.1:3003` |
| `/icon.png`, `/robots.txt`, `/sitemap.xml` | `200` | `127.0.0.1:3003` |
| `/api/v1/vehicles`, `/api/v1/dealers`, `/api/v1/dealers/indiranagar` | `200` | `127.0.0.1:8083` |
| `/actuator/health` (via Nginx) | `404` | Blocked from public proxy |
| All `20` files under `/assets/**` | `200` (`0` failed) | `127.0.0.1:3003` |

## 2. Shared-Server Regression Verification

- `https://ohotechn.com/` → `200` (`oho_tech` online, `ohotech-backend.service` active)
- `https://mect.org.in/` → `200` (all 6 MECT Docker containers healthy)
- **DNS Cutover Readiness:** **READY** for owner Gate 4 approval (`@` `A` → `200.97.161.128`), followed by Certbot SSL and Phase J/K live domain verification.
