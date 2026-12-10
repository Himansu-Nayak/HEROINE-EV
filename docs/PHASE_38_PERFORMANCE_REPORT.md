# PHASE 38 — PERFORMANCE REPORT

- Local `next start` `domcontentloaded` probe (`1280x800`): `/` `5620ms` (cold first request), `/vehicles` `282ms`, `/vehicles/pulse-s` `329ms`, `/reserve` `318ms`, `/account/login` `206ms`, `/contact/inquiry` `191ms`, `/dealers` `82ms`.
- Production build (`npm run build`): `70/70` routes compiled cleanly.
- **Limitation:** Full Lighthouse CLI audit against production CDN was not executed locally (**NOT VERIFIED** for production Core Web Vitals).
