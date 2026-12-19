# Phase 47.1 — Pricing Source-of-Truth Investigation

**Decision status: NEEDS OWNER APPROVAL. No price was changed or selected.**

## Price occurrences and authority

| Value | Evidence | Role |
|---|---|---|
| ₹1,14,900 (`114900`) | `backend/src/main/resources/db/migration/V3__create_vehicle_catalog_tables.sql:55` | V3 seed value for `vehicles.base_price_inr` for `veloce-urban` |
| ₹1,14,900 (`114900`) | `src/lib/pricing/authoritative-catalog.ts:18` | Frontend helper's known backend V3 reference; not a live API query by itself |
| ₹1,19,900 (`119900`) | `src/data/vehicles.ts:116–117` | Static model price and formatted text used by many consumer views |
| ₹1,19,900 (`119900`) | `src/lib/pricing/authoritative-catalog.ts:24` | Frontend static value; helper flags mismatch against known V3 value |
| ₹1,19,900 | RC `src/app/(consumer)/vehicles/veloce-urban/page.tsx:62` and RC documentation across Phases 18–46 | Customer copy/historical reports, not commercial approval |

Repository search finds the same two conflicting amounts in multiple historical audit/release documents, not a third verified commercial amount. Some Phase 21/22 documents call ₹119,900 verified/confirmed in frontend context; later Phase 35–46 owner registers still list the mismatch as unresolved. No signed owner price sheet was found in the evidence reviewed. Thus those later claims do not establish an approved business value.

## Dependency map

```text
V3 migration seed ₹114,900 ──> backend vehicles.base_price_inr ──> VehicleService/API DTO
                                               │
                                               └──> not consistently consumed by consumer price views

src/data/vehicles.ts ₹119,900 ──> product/model pages, compare, pricing/EMI, JSON-LD/static cards
                 │
                 ├──> RC configurator variant price ──> verifiedBasePriceInr/subtotal
                 │                                      └──> RC payment authority -> gateway amount
                 └──> authoritative-catalog helper flags mismatch (not canonicalizing data)

Active reservation: non-payment HELD -> no payable amount or invoice/tax calculation
RC reservation: carries verifiedBasePriceInr and quotation flag -> not a tax/on-road total
RC commerce: unpriced accessories require quotation; tax/delivery/deposit remain null;
             payment route fails closed if quote incomplete or gateway missing.
```

More specifically, active `src/app/(consumer)/pricing/page.tsx` uses `selectedModel.priceInr` and subtracts a UI-selected incentive for an indicative display; `src/components/vehicles/VehicleModelDetailClient.tsx` reads static `VEHICLES`; the backend catalogue API independently reads V3 database state. RC `src/lib/configurator/engine.ts` maps static vehicle data into a variant and computes verified base/accessory subtotal. `src/lib/commerce/pricing-authority.ts` does not query Spring/PostgreSQL: it calls that engine, returns null tax/delivery/deposit, and yields `totalPayableInr` only when selected accessories are priced. RC `/api/commerce/payments/initiate` sends that total to the gateway adapter only when pricing and gateway configuration permit it. V11 stores amount snapshots, but there is no evidence that its rows resolve the source mismatch. Invoice/tax calculation is not implemented in the inspected active or RC commerce path.

All five accessory items in RC `src/data/ecosystem.ts` have `priceInr: 0` and `Price to be announced`; the configurator marks them unverified. Selecting them blocks a final payable amount and forces quotation. Do not treat a zero placeholder as a free item. EMIs are static indicative labels, not a verified lender quote or a calculation derived from the disputed approved price. Discounts/subsidies in the consumer calculator are indicative presentation, not a payment discount contract.

## Owner decision record

**Decision required:** Confirm the approved Veloce Urban base ex-showroom price and authorize the source to update after approval.

- Option A: ₹1,14,900
- Option B: ₹1,19,900
- Option C: another owner-confirmed amount, with approved evidence attached to the decision record

Until a written decision exists, status remains **NEEDS OWNER APPROVAL**. Keep payment fail-closed and do not edit historical migrations or prices.
