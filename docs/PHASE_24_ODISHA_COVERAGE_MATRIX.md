# HEROINE-EV — Phase 24: Odisha 30-District Coverage Matrix

All 30 official districts of Odisha (`https://odisha.gov.in/en/about-us/districts`) are modeled in `src/data/odisha.ts` with:
- Official district spelling, primary service city/town, and verified PIN-code prefixes (`751xxx`–`770xxx`).
- Explicit separation of **Digital Service Availability** (`DIGITAL_SERVICE_AVAILABLE` across all 30 districts) vs **Physical Dealer / Service-Centre Coverage** (`COMING_SOON` / `SERVICE_COVERAGE_UNVERIFIED` until confirmed by actual business records — zero fabricated physical dealer addresses).
