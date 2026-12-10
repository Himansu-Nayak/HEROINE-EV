# HEROINE-EV — Phase 21: Pricing Audit

- **Authoritative Module:** `src/lib/commerce/pricing-authority.ts` (`calculateAuthoritativePricing`) + `POST /api/commerce/pricing`.
- **Verified Vehicle Ex-Showroom Base Prices:** Pulse S `₹1,39,900`, Apex GT `₹1,59,900`, Veloce Urban `₹1,19,900`.
- **Unconfirmed Accessory Prices:** All 5 accessories in `src/data/ecosystem.ts` remain `Price to be announced` (`priceInr: 0`). Whenever attached, `pricingComplete: false`, `quotationRequired: true`, `totalPayableInr: null`, and online payment initiation is blocked (`422 QUOTATION_REQUIRED`).
- **Owner Approval Required:** Confirm accessory INR pricing, applicable GST/RTO/delivery charges, and refundable/non-refundable booking deposit amount before enabling online payment collection.
