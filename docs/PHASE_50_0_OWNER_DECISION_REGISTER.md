# Phase 50.0 — Owner Decision Register

- **Date:** 2026-12-20
- **Branch:** `feat/phase49-odisha-wide-brand-transformation`
- **Baseline HEAD:** `18b14a052222229d568bbf76016a3c3db51fe440` (unchanged; no commit, push, merge, VPS action, migration, or deployment performed)
- **Status of register:** All six topics remain **OPEN / PENDING OWNER DECISION**. No approval value, reference, approver, date, credential, price, coordinate, or claim has been invented in Phase 50.0.
- **Rule:** Until a named owner records an approval with reference/date and the corresponding code/data/report changes are reviewed and re-tested, the related feature remains in its current fail-closed or source-qualified state.

## Summary

| ID | Owner decision topic | Current state | Release impact |
|---|---|---|---|
| OD-01 | Odisha network truth, PIB source archive, verified station/partner/service evidence & OCPP telemetry | `SOURCE_CITED_PENDING_LIVE_RECHECK`; 606 reported statewide (PIB PRID=2204635, 16 Dec 2025; 165 fast + 441 slow); all HEROINE-EV verified categories and verified physical presence/coordinates = 0; no OCPP telemetry | Blocks any increase of verified counts, per-district counts, map pins, service-centre/dealer addresses, or live uptime claims |
| OD-02 | Commercial pricing authority & final vehicle specifications | `PHASE48.1-PRICING-001` pending: Veloce Urban frontend INR 119,900 vs backend V3 seed INR 114,900; approval fields null; final spec caveats unconfirmed | Blocks Veloce payment activation, price reconciliation, and final commercial-spec publication |
| OD-03 | Legal, privacy & corporate disclosure | `terms`/`privacy` remain explicit draft/placeholder legal copy; corporate legal-name usage and Odia legal/safety translations not legally approved | Blocks legal/privacy sign-off for public production release |
| OD-04 | Payment gateway selection, credentials, activation & settlement approval | Gateway unconfigured/fail-closed; no provider selected or credentials supplied; adapter returns `GATEWAY_NOT_CONFIGURED`; settlement disabled for live use | Blocks any online payment collection or live settlement |
| OD-05 | Dealer/partner sender identities & transactional messaging domains | No owner decision on adding Odisha dealer sender identities to `AUTHORIZED_DEALER_EMAILS`; Resend/SMS/WhatsApp production credentials and verified identities pending | Blocks production dealer/partner email identity expansion and live messaging enablement |
| OD-06 | Material Symbols self-hosting decision | Material Symbols Outlined still loads from Google Fonts; CSP allows the exact Google Fonts origins; no new font asset added | Third-party runtime font dependency remains; owner must decide whether self-hosting is required for production |

## OD-01 — Odisha network truth, source archive, verified station/partner/service evidence and OCPP telemetry

- **Decision owner:** Business/commercial owner plus network/operations evidence owner.
- **Current state:**
  - `src/data/odisha-network.ts` records 606 installed public EV charging stations reported statewide by Government of India PIB (PRID=2204635, 16 Dec 2025), split 165 fast + 441 slow.
  - `verificationStatus: SOURCE_CITED_PENDING_LIVE_RECHECK`; `verifiedAt: 2026-12-19`; `liveOcppTelemetryIntegrated: false`; `coordinatesVerified: false`.
  - HEROINE-EV owned, operated, partner-listed, planned, under-development, and unverified-owned counts are all `0`; `independentReportedStations: 606`.
  - `src/data/odisha.ts` lists all 30 official districts with `coordinates: null`, `stationCount: null`, `ownedByHeroineEv: false`, `liveTelemetryVerified: false`. Digital service coverage is 30 districts; verified physical presence and verified coordinates are 0.
  - PIB live re-fetch/archive was not completed in Phase 49.0 (fetch failed in the tool environment); no Phase 50 re-fetch or archive was performed. The Odisha Transport EV mapping URL (`https://odishatransport.gov.in/evmapping`) is recorded as a reference only, not integrated.
  - No HEROINE-EV ownership documents, partner MOUs, leases, service-centre addresses, site coordinates, or OCPP/telemetry feeds were supplied.
- **What the code deliberately keeps blocked:**
  - No map pins, per-district counts, operator names, street addresses, bay counts, uptime, ratings, or testimonials are rendered from unverified data.
  - Mandatory qualifier/disclosure accompanies `606`/`400+`: reported stations include independent stations and are not all owned, operated, or affiliated with HEROINE-EV; live uptime/connector status is not verified.
- **Required owner action before changing any claim:**
  1. Re-download and archive PIB PRID=2204635 (or successor evidence) with archive date/hash; confirm 606 / 165 / 441 or record corrected authoritative figures.
  2. Decide whether documentary/operational evidence exists for any HEROINE-EV-owned, operated, partner-listed, planned, or under-development station; provide evidence references.
  3. For each verified station/partner/service site, supply: legal/site/partner evidence, verified address, verified coordinates, connector/bay specification, commissioning/planned status, and OCPP/telemetry evidence where applicable.
  4. Confirm district-level attribution and service-centre coverage before enabling per-district counts or physical-presence claims.
  5. Record approval reference, approver, date, and exact approved values; then update `src/data/odisha-network.ts`, `src/data/odisha.ts`, tests, and verification reports in a separate reviewed change.
- **Acceptance criteria:** Evidence-backed counts and claims only; all HEROINE-EV categories remain 0 unless individually evidenced; `tests/phase49_odisha_brand.test.mjs` and related tests updated and passing; PIB/module verification metadata reflects actual archive evidence.
- **Release impact:** Until OD-01 is decided, the existing source-qualified model may remain published, but no additional network counts, pins, locations, or uptime claims may be introduced.

## OD-02 — Commercial pricing authority and final vehicle specifications

- **Decision owner:** Commercial/business owner (pricing), product/engineering owner (final specification publication).
- **Current state:**
  - `PHASE48.1-PRICING-001` in `src/lib/pricing/owner-decisions.ts` remains `PENDING_OWNER_APPROVAL` for Veloce Urban:
    - Frontend static price: INR 119,900.
    - Backend V3 seed price: INR 114,900.
    - `approvedExShowroomInr`, `approvalReference`, `approvedBy`, `approvedAt` are all `null`.
  - `pricing-authority.ts` blocks Veloce payment activation and reports the blocker in pricing responses; unverified accessories require a studio quotation and block final payable totals.
  - Pulse S and Apex GT static/seed prices reconcile in existing tests; Veloce Urban remains intentionally flagged.
  - The five accessory quotation policy, taxes, delivery charges, reservation deposit, and final payable rules are not owner-approved as a complete commercial price sheet.
  - Final vehicle specifications and caveats displayed on vehicle pages (including range/battery/performance/warranty/safety wording) remain pre-existing published content requiring owner confirmation; no unverified specification was newly invented in Phase 49/50.
- **Required owner action:**
  1. Approve one authoritative Veloce Urban ex-showroom base price (INR 119,900, INR 114,900, or another explicitly supported amount).
  2. Supply approval reference, approver, and date; complete the `VELOCE_URBAN_PRICING_DECISION` fields and set status to `APPROVED` only with evidence.
  3. Confirm the accessory quotation policy and whether taxes/delivery/deposit should be shown or kept quotation-only.
  4. Confirm final vehicle specifications and caveats for all published models.
  5. Authorize synchronization across frontend static data, backend seed/migration, catalogue API, configurator, pricing authority, customer-facing checkout/reservation flows, and regression tests.
- **Acceptance criteria:** A single approved price/specification source across frontend, backend seed/migration, catalogue API, and configurator; tests assert the approved amount; `pricing.authoritative` and Veloce blocker tests updated only from the recorded approval.
- **Release impact:** Blocks commercial price publication consistency and Veloce payment activation. Until decided, payment remains blocked for Veloce and incomplete accessory configurations.

## OD-03 — Legal, privacy, and corporate disclosure approval

- **Decision owner:** Legal/compliance owner and authorised corporate representative.
- **Current state:**
  - `src/app/(consumer)/terms/page.tsx` and `src/app/(consumer)/privacy/page.tsx` are explicit draft/placeholder legal surfaces pending legal review.
  - Corporate/legal entity name used in brand/footer/meta is `Kampa Infra and Renewable Energy Developer Private Limited`; its public use and any regulatory disclosures require owner/legal approval.
  - Network disclosure wording is source-qualified but is not a legal opinion; Odisha legal, warranty, and safety translations/copy were not legally reviewed.
- **Required owner action:**
  1. Provide legally reviewed Terms of Service and Privacy Policy copy (and any required jurisdiction-specific disclosures).
  2. Approve or correct corporate legal-name usage, registered-entity details, grievance/contact disclosures, and warranty/safety language.
  3. Confirm whether Odia legal/safety translations require professional review before publication.
  4. Record approver, approval reference, date, and approved copy/version; update legal pages only in a separate reviewed change.
- **Acceptance criteria:** Legal pages no longer carry draft/placeholder status; approved copy matches the recorded corporate/legal disclosures and has owner/legal sign-off.
- **Release impact:** Blocks legal/privacy production sign-off. Technical tests cannot substitute for this approval.

## OD-04 — Payment gateway selection, credentials, activation, and settlement approval

- **Decision owner:** Finance/payments owner plus business owner with authority to approve payment collection.
- **Current state:**
  - No payment provider is selected or configured. `RAZORPAY_*`, `CASHFREE_*`, and `PHONEPE_*` credentials are absent from the repository; `.env.example` contains placeholders only.
  - `getPaymentGatewayStatus()` reports unconfigured; `initiateGatewayPayment()` is fail-closed and returns `GATEWAY_NOT_CONFIGURED` even if credentials are present ("requires live sandbox API activation").
  - Pricing API reports `paymentEligible=false` and blocks payment for Veloce Urban (`PHASE48.1-PRICING-001`) and unverified accessories.
  - Webhook verification and settlement exist for verified events only; missing signature/secret fails closed; PostgreSQL settlement is atomic/idempotent and reconciles mismatches.
  - `POST /api/commerce/payments/initiate` does not yet explicitly check `pricing.paymentEligible`; current adapter fail-closed behavior prevents misuse, but the check must be added before a live adapter is enabled.
- **Required owner action:**
  1. Select a payment provider (Razorpay, Cashfree, PhonePe, or another approved provider) with commercial/risk rationale.
  2. Complete KYC/merchant onboarding and provide production/sandbox credentials through an approved secret channel (never committed to the repo).
  3. Approve webhook secrets, callback URLs, settlement/refund/reconciliation policy, and customer payment notices.
  4. Authorize a separate implementation change to enable a live adapter and enforce `paymentEligible`; complete sandbox end-to-end verification before any production activation.
  5. Record explicit approval reference, approver, date, selected provider, and activation scope.
- **Acceptance criteria:** Provider credentials present only in approved deployment secrets; webhook signature verification tested end-to-end; payment initiation checks `pricing.paymentEligible`; settlement/reconciliation verified against sandbox; explicit owner approval recorded before live collection.
- **Release impact:** Blocks all online payment collection and live settlement. The release can remain a non-payment allocation-hold platform only if the owner explicitly accepts that scope.

## OD-05 — Dealer/partner sender identities and transactional messaging domains

- **Decision owner:** Business/operations owner and email/communications owner.
- **Current state:**
  - Resend sender defaults and production runtime validation require `heroineev.com` verified sender/domain and `RESEND_WEBHOOK_SECRET`; real credentials are not present in the repository.
  - `AUTHORIZED_DEALER_EMAILS` / existing email recipient authorization has not been expanded with Odisha dealer sender identities; legacy compatibility keys remain as implemented.
  - SMS/WhatsApp sender identities and DLT/WhatsApp approvals remain unconfigured/optional per existing environment placeholders.
- **Required owner action:**
  1. Decide whether Odisha dealer/partner sender identities should be added to `AUTHORIZED_DEALER_EMAILS` and provide the exact verified addresses/domains and ownership evidence.
  2. Confirm the production verified Resend domain, from/reply-to identities, webhook endpoint, and secret handling.
  3. If SMS/WhatsApp is in production scope, provide approved provider credentials, DLT entity/template IDs, and sender headers.
  4. Record approval reference, approver, date, and exact identity list.
- **Acceptance criteria:** Only approved sender/recipient identities are authorised; production credentials are injected via deployment secrets; relevant tests updated for the new identities; no unverified dealer sender is added silently.
- **Release impact:** Blocks expansion of dealer/partner email identities and live transactional messaging beyond the currently configured/validated provider defaults.

## OD-06 — Material Symbols self-hosting decision

- **Decision owner:** Product/engineering owner (with security/privacy review as needed).
- **Current state:**
  - Material Symbols Outlined is loaded at runtime from Google Fonts via `<link>` in `src/app/layout.tsx`.
  - CSP allows the exact required Google Fonts origins (`fonts.googleapis.com`, `fonts.gstatic.com`); no wildcard is used.
  - No font asset was added in Phase 49.0/50.0; the production browser audit observed icons loading and zero console errors with network access available.
- **Required owner action:**
  1. Decide whether production must self-host/subset Material Symbols Outlined (or accept the external Google Fonts dependency).
  2. If self-hosting is required, provide/approve the font asset/license, update layout/CSP/tests, and verify offline rendering.
  3. Record the decision, approver, and date.
- **Acceptance criteria:** Either an explicitly accepted external-font runtime dependency is documented, or self-hosted font assets are added with updated CSP and verified icon/accessibility tests.
- **Release impact:** Not a fail-closed code blocker, but an open operational/privacy/offline-rendering decision that must be acknowledged before production sign-off.

## Release Authorization Note

These six topics are owner decisions, not engineering blockers that may be resolved by assumption. Even after they are decided, no commit, push, branch merge, VPS change, migration, or production deployment is authorised by Phase 50.0; those actions require separate explicit owner authorisation and the deployment checklist in `docs/PHASE_50_0_RELEASE_READINESS_REPORT.md`.
