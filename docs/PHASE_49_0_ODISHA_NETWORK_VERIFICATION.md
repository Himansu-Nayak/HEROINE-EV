# Phase 49.0 — Odisha Network Verification

- **Date:** 2026-12-19
- **Central source of truth:** `src/data/odisha-network.ts` (backed by `src/data/odisha.ts`)
- **Verification status:** `SOURCE_CITED_PENDING_LIVE_RECHECK`
- **Data model version:** `phase49.0`
- **Last verification stamp:** `2026-12-19`

## 1. Source Register

| Source | Identifier / URL | Date | What It Supports | Re-check Status |
|---|---|---|---|---|
| Government of India, Press Information Bureau (PIB) | `PRID=2204635` — https://www.pib.gov.in/PressReleasePage.aspx?PRID=2204635 | Reported 2025-12-16 | 606 installed public EV charging stations across Odisha (165 fast + 441 slow) | Source-cited from existing repository evidence; **live re-fetch not executed in this session** |
| Odisha Transport EV Mapping portal | https://odishatransport.gov.in/evmapping | Reference URL recorded | State EV mapping reference for future district/station verification | Reference only; **not fetched/verified in this session** |
| HEROINE-EV internal registry / live API | `/api/v1/dealers` etc. | Runtime | Registry entries when backend is populated | Backend offline in smoke environment; no verified Odisha entries published |

## 2. Verified Network Truth Model

`ODISHA_VERIFIED_NETWORK` in `src/data/odisha-network.ts`:

| Field | Value | Interpretation |
|---|---:|---|
| `reportedStatewideInstalledStations` | 606 | Installed public EV charging stations reported across Odisha by PIB (16 Dec 2025). |
| `reportedFastChargers` | 165 | Fast chargers within the reported statewide total. |
| `reportedSlowChargers` | 441 | Slow chargers within the reported statewide total. |
| `reportedDate` | 2025-12-16 | PIB report date. |
| `independentReportedStations` | 606 | Reported stations treated as independent of HEROINE-EV ownership. |
| `heroineEvOwnedVerified` | 0 | No documentary ownership proof attached. |
| `heroineEvOperatedVerified` | 0 | No live OCPP/operations evidence attached. |
| `partnerStationsVerified` | 0 | No verified partner agreements attached. |
| `plannedStationsVerified` | 0 | No verified planned sites attached. |
| `underDevelopmentStationsVerified` | 0 | No verified active builds attached. |
| `heroineEvOwnedUnverified` | 0 | No unverified owned-station count published. |
| `districtsTotal` | 30 | All official Odisha districts represented. |
| `districtsWithDigitalServiceCoverage` | 30 | Digital enquiry/request flows available statewide. |
| `districtsWithVerifiedPhysicalPresence` | 0 | No verified physical HEROINE-EV studio/dealer/service address yet. |
| `districtsWithVerifiedCoordinates` | 0 | No verified station/studio coordinates in platform data. |
| `liveOcppTelemetryIntegrated` | false | No live charger uptime/connector telemetry. |
| `coordinatesVerified` | false | Coordinates must not be rendered as verified pins. |

### Reporting claim

- **Brand line:** `400+ EV Stations. One Growing Electric Mobility Network.`
- **Derivation:** `606` PIB-reported installed stations satisfies `400+`.
- **Mandatory qualifier:** “Reported by Government of India PIB (PRID=2204635, 16 Dec 2025). Includes independently reported stations; not all are owned, operated, or affiliated with HEROINE-EV. Live uptime and connector status are not verified.”
- **Shared disclosure (`ODISHA_NETWORK_DISCLOSURE`):** Used in locator, coverage, dealers, footer, and terms.

## 3. Category Separation

| Category | Verified Count | Status | Rendered Where |
|---|---:|---|---|
| HEROINE-EV Owned | 0 | Documentary proof pending | Homepage cards, locator summary, coverage matrix |
| HEROINE-EV Operated | 0 | OCPP live telemetry pending | Locator summary, category label map |
| Partner Listed | 0 | Partner agreements pending | Locator/category counts |
| Planned | 0 | No verified planned sites | Locator/category counts |
| Under Development | 0 | No verified active builds | Locator/category counts |
| Independently Reported | 606 | PIB statewide report, 16 Dec 2025 | Homepage, locator, coverage, charging page |

`ODISHA_NETWORK_CATEGORY_LABELS` and `ODISHA_NETWORK_CATEGORY_COUNTS` provide consistent labels/counts for reuse.

## 4. District Discovery Data

- `ODISHA_CHARGING_DISCOVERY` derives 30 district-level nodes from `ODISHA_DISTRICTS`.
- Every node intentionally has:
  - `stationCount: null`
  - `coordinates: null`
  - `ownedByHeroineEv: false`
  - `liveTelemetryVerified: false`
  - `category: 'UNVERIFIED_DISTRICT_DISCOVERY'`
  - `countNote` referencing the statewide PIB total and `0 verified` ownership.
- Removed pseudo directory entries / generic operators / approximate coordinates that previously risked appearing as real stations.
- No per-district station counts, operator names, street addresses, pin codes, bay counts, or coordinates are invented.

## 5. Verification Method & Evidence

### Automated evidence (executed)

- `tests/phase49_odisha_brand.test.mjs` — **5/5 pass**:
  - Asserts brand state/network lines and centralized model.
  - Asserts `606` equals `165 + 441`; all HEROINE-EV verified categories are `0`; 30 digital districts; 0 verified presence/coordinates; `liveOcppTelemetryIntegrated === false`; `coordinatesVerified === false`.
  - Asserts disclosure includes `PRID=2204635` and “does not claim ownership”.
  - Asserts every discovery node has `coordinates: null`, `stationCount: null`, `ownedByHeroineEv: false`, `liveTelemetryVerified: false`.
- `tests/phase24_odisha_otp.test.mjs`: preserves 30 districts, Odia names, `165 + 441 = 606`, `reportedDate = 2025-12-16`.
- `tests/phase25_customer_journey.test.mjs`: preserves district routing and PIN validation (`751001` valid, rejected non-Odisha example).
- `tests/phase49_odisha_brand.test.mjs` source scans confirmed removal of fabricated metrics/press logos/non-Odisha defaults and legacy `Synapse`/`SuperGrid` terms from customer-facing surfaces (see `PHASE_49_0_CONTENT_AUDIT.md`).
- Full unit/contract suite excluding Postgres integration: **100/100 pass, 0 fail** (2026-12-19).

### Live source recheck (executed in final QA)

- `webfetch https://www.pib.gov.in/PressReleasePage.aspx?PRID=2204635` — **fetch failed** in the tool environment (`Unable to fetch ...`). The PIB figures remain source-cited from existing repository evidence, not independently re-downloaded. `verificationStatus` stays `SOURCE_CITED_PENDING_LIVE_RECHECK`.
- `webfetch https://odishatransport.gov.in/evmapping` — **reachable** (Odisha Motor Vehicle Department page titled “Ev Charging Station Location”). Text extraction showed a map legend with layers for “Operational OSRTC Charging station”, “Upcoming / Planned OSRTC Charging station”, “Operational - Charging station”, and “Upcoming / Planned - Charging station”. No tabular statewide counts, per-district counts, station names, or coordinates were present in the static text and no map data endpoint was extracted or integrated. It remains a reference URL only.

### Not available / limitations

- No HEROINE-EV ownership documents, partner MOUs, site leases, or OCPP telemetry feeds were supplied; therefore owned/operated/partner/planned/under-development verified counts cannot be raised above `0`.
- No individual station coordinates/addresses were verified; therefore no station pins are rendered.
- `tests/phase26_postgres_integration.test.mjs` was not executed; no isolated PostgreSQL instance was provisioned for this run.

## 6. Owner Verification Checklist Before Raising Any Claim

1. Re-download/archive PIB `PRID=2204635` and confirm 606 / 165 / 441; record archive hash/date.
2. Obtain official Odisha district-wise charging data or state EV mapping extract; verify per-district attribution before showing district counts.
3. For each HEROINE-EV station or partner site: collect site ownership/lease or partner agreement, address, coordinates, connector/bay specification, commissioning date, and OCPP/telemetry evidence.
4. Update `ODISHA_VERIFIED_NETWORK` counts and `ODISHA_CHARGING_DISCOVERY` records from the verified register only; add pins only after coordinate verification.
5. Re-run `tests/phase49_odisha_brand.test.mjs` and update `verificationStatus` / `verifiedAt` with evidence links.
6. Keep the mandatory qualifier and disclosure whenever `606` or `400+` is cited.

## 7. Claim Safety Rules Enforced

- Never state or imply HEROINE-EV owns/operates all reported Odisha chargers.
- Never present `606` as live/operational uptime or HEROINE-EV asset count.
- Never render map pins, addresses, ratings, testimonials, or per-district counts without verified data.
- Distinguish digital service coverage (30 districts) from physical presence (0 verified).
- Label illustrative UI telemetry clearly as preview/demo, not live vehicle data.
- Keep pricing conflict and payment gateway decisions in owner-decision tracking rather than resolving silently.
