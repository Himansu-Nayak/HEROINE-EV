# HEROINE-EV — DNS Cutover Report (Gate 6.3)

**Date / Time:** 2026-12-07T21:04+05:30 (`15:34 UTC`)  
**Domain:** `heroineev.com` (`www.heroineev.com`)  
**Nameservers (Preserved):** `lunar.dns-parking.com`, `solar.dns-parking.com`

## 1. Before / After DNS Record Comparison

| Type | Name | Before | After | Status |
| --- | --- | --- | --- | --- |
| `A` | `@` | `2.57.91.91` | **`200.97.161.128`** | **Updated & Propagated** |
| `AAAA` | `@` | None | None | Verified clean |
| `CNAME` | `www` | `heroineev.com` | `heroineev.com` | **Preserved** |
| `MX` | `@` | `mx1.hostinger.com`, `mx2.hostinger.com` | Unchanged | **Preserved** |
| `TXT` | `@` | `v=spf1 include:_spf.mail.hostinger.com ~all` | Unchanged | **Preserved** |
| `TXT` | `_dmarc` | `v=DMARC1; p=none` | Unchanged | **Preserved** |
| `CNAME` | `hostingermail-a/b/c._domainkey` | `hostingermail-*.dkim.mail.hostinger.com` | Unchanged | **Preserved** |
| `CNAME` | `autodiscover`, `autoconfig` | `*.mail.hostinger.com` | Unchanged | **Preserved** |

## 2. Propagation Verification

- `8.8.8.8`: `heroineev.com` → `200.97.161.128`, `www.heroineev.com` → `200.97.161.128`
- `1.1.1.1`: `heroineev.com` → `200.97.161.128`, `www.heroineev.com` → `200.97.161.128`
- `lunar.dns-parking.com`: `heroineev.com` → `200.97.161.128`, `www.heroineev.com` → `200.97.161.128`
- `solar.dns-parking.com`: `heroineev.com` → `200.97.161.128`, `www.heroineev.com` → `200.97.161.128`
