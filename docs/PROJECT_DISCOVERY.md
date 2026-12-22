# HEROINE-EV — Project Discovery & Baseline (Phase 0)

**Date:** 2026-12-07  
**Repository:** `Himansu-Nayak/HEROINE-EV` (`main` @ `a487139`, release `v1.0.0-rc1`)  
**Live URL:** `https://heroineev.com/`

## 1. Technology Stack & Versions
- **Frontend:** Next.js `16.0.0` (`16.4.6` Turbopack build), React `19.0.0`, TypeScript `5.7.0`, Tailwind CSS `^4.0.0`, Zod `^4.6.7`.
- **Fonts:** `@fontsource/space-grotesk` (`400–700`), `@fontsource/jetbrains-mono` (`400–700`), `geist` (`GeistSans`/`GeistMono`), plus Google Fonts `Material Symbols Outlined` `<link>` in `layout.tsx`.
- **Backend:** Java `21`, Spring Boot `3.4.3`, Spring Security, Spring Data JPA, Flyway (`V1`–`V9`), PostgreSQL `18.6` (`heroine_ev_db`).
- **Hosting:** Shared Hostinger VPS (`200.97.161.128`), PM2 `heroine_ev` (`127.0.0.1:3003`), systemd `heroine-ev-backend.service` (`127.0.0.1:8083`), Nginx reverse proxy + Let's Encrypt ECDSA SSL.

## 2. Baseline Verification State
- Backend `mvn test`: `24/24` passing.
- Frontend `next typegen`, `tsc --noEmit`, `eslint .`, `next build`: `0` errors (`68` routes).
- Unit/Integrity (`node --test`): `11/11` passing.
- Live `https://heroineev.com/`: `17/17` routes `200 OK`, `3/3` APIs `200 OK`, `72/72` CDP viewport checks `0` issues.
