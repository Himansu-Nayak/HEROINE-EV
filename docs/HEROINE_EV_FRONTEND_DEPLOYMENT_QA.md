# HEROINE-EV — Frontend Deployment QA Report

**Release:** `v1.0.0-rc1` (`a487139`)  
**Process Manager:** PM2 `heroine_ev` (`/opt/heroine-ev/deployment/ecosystem.heroine.config.cjs`)  
**Directory:** `/opt/heroine-ev/frontend` → `/opt/heroine-ev/releases/v1.0.0-rc1-a487139/frontend`

---

## 1. Build & Quality Gates

- Local gates: `npx next typegen`, `npm run typecheck`, `npm run lint`, `npm run build` (`68` routes), `node --test` (`11/11`) — all **PASSED**.
- VPS production build (`npm ci --include=dev && npm run build` with `NEXT_PUBLIC_SITE_URL=https://heroineev.com`, `NEXT_PUBLIC_API_BASE_URL=https://heroineev.com/api/v1`, `NEXT_PUBLIC_PROTOTYPE_MODE=false`) — **PASSED**.

## 2. Runtime & Asset Verification

- **Binding:** `ss -tlnp` confirms `127.0.0.1:3003` only (`pid=3344576`).
- **PM2 Isolation:** `heroine_ev` is `online` (`138.7mb`); existing `oho_tech` (`24D` uptime) remained untouched.
- **Direct Upstream:** `curl -sI http://127.0.0.1:3003/` → `HTTP/1.1 200 OK` with security headers (`X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`).
- **Assets via Nginx (`Host: heroineev.com`):** `20/20` official brand, scooter, specification, and finance logos returned `200 OK` (`ASSETS_FAILED=0`), plus `/icon.png` → `200 OK`.
