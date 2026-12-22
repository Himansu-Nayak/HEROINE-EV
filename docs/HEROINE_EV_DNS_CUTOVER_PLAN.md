# HEROINE-EV — Phase G: DNS Cutover Plan (`heroineev.com`)

**Status:** **Prepared — STOPPED at Gate 4 (Explicit Owner Approval Required)**  
**Current Nameservers (Hostinger):** `lunar.dns-parking.com`, `solar.dns-parking.com` (**DO NOT CHANGE**)

---

## 1. Pre-Cutover Investigation Summary

- Current `A` record (`@`): `2.57.91.91` → Verified via `curl -sL https://heroineev.com` as Hostinger DNS parking page (`Server: hcdn`, `<title>Parked Domain name on Hostinger DNS system</title>`).
- Target Shared VPS: `200.97.161.128` (`srv2000528`).

---

## 2. Exact Proposed DNS Record Table

| Type | Name | Current Content | Target Content | Action |
| --- | --- | --- | --- | --- |
| `A` | `@` | `2.57.91.91` | **`200.97.161.128`** | **Update after VPS + Nginx readiness & Gate 4 approval** |
| `CNAME` | `www` | `heroineev.com` | `heroineev.com` | **Preserve** |
| `MX` | `@` | `mx1.hostinger.com`, `mx2.hostinger.com` | Unchanged | **Preserve** |
| `TXT` | `@` | `v=spf1 include:_spf.mail.hostinger.com ~all` | Unchanged | **Preserve** |
| `TXT` | `_dmarc` | `v=DMARC1; p=none` | Unchanged | **Preserve** |
| `CNAME` | `hostingermail-a/b/c._domainkey` | Existing DKIM values | Unchanged | **Preserve** |
| `CNAME` | `autodiscover`, `autoconfig` | Existing values | Unchanged | **Preserve** |

**Prohibited Actions:** Do NOT change nameservers, do NOT use "Reset DNS records", and do NOT create an `api.` subdomain.

---

## 3. Cutover Execution & Verification Checklist

1. Confirm VPS local health (`127.0.0.1:3003`, `127.0.0.1:8083/actuator/health`) and `curl -H "Host: heroineev.com" http://127.0.0.1/`.
2. Owner updates `@` `A` record to `200.97.161.128` in Hostinger DNS panel.
3. Verify propagation: `Resolve-DnsName heroineev.com -Type A` → `200.97.161.128` and `www.heroineev.com` → `200.97.161.128`.
4. Verify MX/SPF/DKIM/DMARC records remain intact.
5. Issue Let's Encrypt SSL via `certbot --nginx -d heroineev.com -d www.heroineev.com`.
