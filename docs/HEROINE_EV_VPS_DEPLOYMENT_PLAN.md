# HEROINE-EV — Shared VPS Isolated Deployment Plan

**Target Server:** `200.97.161.128` (`srv2000528`)  
**Domains:** `heroineev.com`, `www.heroineev.com`  
**Status:** **Prepared (Gate 2) — Awaiting Gate 3/4/5/6 Owner Approval**

---

## 1. Isolated Directory & Service Architecture (`/opt/heroine-ev/`)

```text
/opt/heroine-ev/
├── frontend/          # Next.js 16 production app (symlink or release checkout)
├── backend/           # Spring Boot 3.4.3 JAR + application-prod.yml overrides
├── releases/          # Timestamped immutable release directories
├── shared/            # Persistent .env.production & backend .env (chmod 600)
├── backups/           # Pre-deployment PostgreSQL & Nginx backups
├── logs/              # Dedicated PM2 & backend logs
└── deployment/        # Helper deploy/rollback scripts for HEROINE-EV only
```

| Component | Isolation Design | Port / Binding |
| --- | --- | --- |
| **Frontend (`heroine_ev`)** | Dedicated PM2 process (`heroine_ev`, fork mode, `HOSTNAME=127.0.0.1`, `PORT=3003`) | `127.0.0.1:3003` |
| **Backend (`heroine-ev-backend.service`)** | Dedicated `systemd` unit running `java -jar` (`SPRING_PROFILES_ACTIVE=prod`, `server.address=127.0.0.1`, `SERVER_PORT=8083`) | `127.0.0.1:8083` |
| **Database (`heroine_ev_db`)** | Dedicated database on host PostgreSQL 18 (`127.0.0.1:5432`) with least-privilege role `heroine_ev_user` | `127.0.0.1:5432` |
| **Nginx Virtual Host** | Separate file `/etc/nginx/sites-available/heroineev.com` symlinked to `sites-enabled/` | `:80` / `:443` |

> **Why Same-Origin `/api/v1/` Proxying:**  
> Proxying `location ^~ /api/v1/` in Nginx to `http://127.0.0.1:8083` keeps frontend (`https://heroineev.com`) and backend (`https://heroineev.com/api/v1`) on the same origin:
> - Eliminates cross-site cookie (`SameSite`) issues for `SessionAuthFilter` + `CsrfHeaderFilter`.
> - Requires no `api.` DNS subdomain.
> - Preserves OHO TECH (`3000`/`8080`) and MECT (`3001`/`8081` & `3002`/`8082`) untouched.

---

## 2. Proposed Nginx Server Block (`/etc/nginx/sites-available/heroineev.com`)

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name heroineev.com www.heroineev.com;

    # Backend API (Spring Boot on 127.0.0.1:8083)
    location ^~ /api/v1/ {
        proxy_pass http://127.0.0.1:8083;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }

    # Next.js Frontend (PM2 heroine_ev on 127.0.0.1:3003)
    location / {
        proxy_pass http://127.0.0.1:3003;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 60s;
    }
}
```
*(After DNS cutover to `200.97.161.128` is verified, `certbot --nginx -d heroineev.com -d www.heroineev.com` will add the managed `443 ssl` block and `80 -> 443` redirect without touching OHO TECH or MECT certificates.)*

---

## 3. Production Environment Configuration (Redacted)

### Frontend (`/opt/heroine-ev/shared/frontend.env`)
- `NODE_ENV=production`
- `PORT=3003`
- `HOSTNAME=127.0.0.1`
- `NEXT_PUBLIC_SITE_URL=https://heroineev.com`
- `NEXT_PUBLIC_API_BASE_URL=https://heroineev.com/api/v1`
- `NEXT_PUBLIC_PROTOTYPE_MODE=false`

### Backend (`/opt/heroine-ev/shared/backend.env`)
- `SPRING_PROFILES_ACTIVE=prod`
- `SERVER_PORT=8083`
- `SERVER_ADDRESS=127.0.0.1`
- `DB_HOST=127.0.0.1`
- `DB_PORT=5432`
- `DB_NAME=heroine_ev_db`
- `DB_USERNAME=heroine_ev_user`
- `DB_PASSWORD=<generated-strong-secret>`
- `APP_CORS_ALLOWED_ORIGINS=https://heroineev.com,https://www.heroineev.com`
- Optional SMTP/Notification vars (`SPRING_MAIL_*`, `APP_NOTIFICATIONS_EMAIL_FROM`) if owner supplies SMTP credentials.

> **Important Pre-Deploy Code Note (`ProdEmailService.java`):**  
> Currently, `ProdEmailService` throws `IllegalStateException` when verification/password-reset emails are triggered under `prod`. If SMTP credentials are not yet ready for Phase 3.1 launch, `ProdEmailService` should either be wired to `JavaMailSender` (when `spring.mail.host` is configured) with graceful fallback logging when SMTP is unconfigured, OR SMTP credentials must be supplied before launch.

---

## 4. Controlled Execution Sequence (Upon Owner Approval)

1. **Gate 3 & 6:** Create `/opt/heroine-ev/*`, create `heroine_ev_db` + `heroine_ev_user` in host PostgreSQL (`127.0.0.1:5432`), verify backup directory.
2. **Gate 5:** Upload/build backend JAR (`mvn -DskipTests package`), start `heroine-ev-backend.service` on `127.0.0.1:8083`, verify Flyway `V1`–`V9` and `curl http://127.0.0.1:8083/actuator/health`.
3. **Gate 5:** Upload/build Next.js frontend with `NEXT_PUBLIC_PROTOTYPE_MODE=false`, start PM2 `heroine_ev` on `127.0.0.1:3003`, verify `curl -I http://127.0.0.1:3003/`.
4. **Gate 3:** Back up `/etc/nginx/sites-available/`, install `/etc/nginx/sites-available/heroineev.com`, symlink to `sites-enabled/`, run `nginx -t`, reload Nginx, and test locally with `curl -H "Host: heroineev.com" http://127.0.0.1/`.
5. **Gate 4:** Owner updates Hostinger DNS `@` A record → `200.97.161.128` (preserving `www`, `MX`, `SPF`, `DKIM`, `DMARC`, `autodiscover`, `autoconfig`).
6. **Gate 5:** Verify DNS propagation, run `certbot --nginx -d heroineev.com -d www.heroineev.com`, verify HTTPS + `certbot renew --dry-run`.
7. **Gate 7:** Execute Phase J (Live Production QA) and Phase K (OHO TECH + MECT + HEROINE-EV shared-server regression checks).
