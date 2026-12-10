# PHASE 41 — PERFORMANCE REPORT

- Local `next start` `domcontentloaded` measurements (`1280x800`): `/` `5620ms` (cold), `/vehicles` `282ms`, `/vehicles/pulse-s` `329ms`, `/reserve` `318ms`, `/account/login` `206ms`, `/contact/inquiry` `191ms`, `/dealers` `82ms`.
- Backend test suite (`mvn clean test package -q`, 32 tests across 6 classes + JaCoCo): `3m19s`, exit `0`.
- **Limitation:** Production-scale CDN Lighthouse & multi-node load testing were not executed under the local production freeze.
