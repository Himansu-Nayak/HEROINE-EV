# HEROINE-EV — SSL Certificate & HTTPS Report (Gates 6.5–6.6)

**Date / Time:** 2026-12-07T15:35 UTC  
**Virtual Host:** `/etc/nginx/sites-available/heroineev.com`  
**Pre-Certbot Backup:** `/opt/heroine-ev/backups/heroineev.com.pre-certbot.*`

## 1. Certificate Details

- **Issuer:** Let's Encrypt (`ECDSA`)
- **Certificate Name:** `heroineev.com`
- **Covered Domains:** `heroineev.com`, `www.heroineev.com`
- **Serial Number:** `693725547f1deaa24d76885a87e2f663606`
- **Expiry:** `2027-03-07 14:36:32+00:00` (`VALID: 89 days`)
- **Paths:** `/etc/letsencrypt/live/heroineev.com/fullchain.pem`, `/etc/letsencrypt/live/heroineev.com/privkey.pem`

## 2. Canonical Redirects & Renewal Verification

- `http://heroineev.com/` → `301 Moved Permanently` → `https://heroineev.com/`
- `http://www.heroineev.com/` → `301 Moved Permanently` → `https://www.heroineev.com/` → `301 Moved Permanently` → `https://heroineev.com/`
- `https://heroineev.com/` → `HTTP/1.1 200 OK`
- `certbot renew --dry-run --cert-name heroineev.com` → **Succeeded** (`Congratulations, all simulated renewals succeeded`).
- `nginx -t` → **Passed** (`syntax is ok`, unrelated OHO TECH and MECT configurations untouched).
