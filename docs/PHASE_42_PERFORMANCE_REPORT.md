# PHASE 42 — PERFORMANCE REPORT (LOCAL MEASURED)

Measured locally against `next start -p 3142 -H 127.0.0.1` (`15` requests per route, `0%` HTTP error rate):
- `/`: P50 `13.9 ms`, P95 `33.2 ms`, avg `14.4 ms`
- `/vehicles`: P50 `7.3 ms`, P95 `29.0 ms`, avg `8.7 ms`
- `/vehicles/pulse-s`: P50 `7.4 ms`, P95 `26.6 ms`, avg `9.0 ms`
- `/reserve`: P50 `4.4 ms`, P95 `23.3 ms`, avg `5.9 ms`
- `/account/login`: P50 `4.1 ms`, P95 `19.4 ms`, avg `5.1 ms`
- `/contact/inquiry`: P50 `4.8 ms`, P95 `18.5 ms`, avg `5.9 ms`
- `/dealers`: P50 `4.7 ms`, P95 `17.1 ms`, avg `5.5 ms`

**Limitation:** Local loopback measurements do not represent production CDN or multi-node database load capacity.
