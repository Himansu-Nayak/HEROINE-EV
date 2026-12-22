# HEROINE-EV — Production Security Verification (Gate 6.9)

**Date / Time:** 2026-12-07T15:37 UTC  
**Target:** `https://heroineev.com` / `200.97.161.128`

| Control | Verification | Status |
| --- | --- | --- |
| Loopback Isolation | `127.0.0.1:3003`, `127.0.0.1:8083`, `127.0.0.1:5432` via `ss -tlnp` | **Passed** |
| Firewall (UFW) | Active; only `22/tcp`, `80/tcp`, `443/tcp` open | **Passed** |
| HTTPS & Redirects | `http://` & `https://www.` 301 → `https://heroineev.com/` | **Passed** |
| TLS Certificate | Let's Encrypt ECDSA valid until `2027-03-07` | **Passed** |
| Actuator & `.env` Protection | `https://heroineev.com/actuator/health` → `404`; `/.env` → `404` | **Passed** |
| Secret Hygiene | `/opt/heroine-ev/shared/*.env` mode `0600` (`root:root`); zero DB/API secrets in `backend.log` | **Passed** |
| Security Headers | `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` | **Passed** |
| Email & Payments | SMTP unconfigured (`ProdEmailService` safe disabled log); no payment gateway (non-payment `HELD` only) | **Documented Limitation** |
