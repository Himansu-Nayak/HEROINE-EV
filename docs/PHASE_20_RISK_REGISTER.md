# HEROINE-EV — Phase 20: Risk Register

| Risk ID | Risk Description | Mitigation |
| --- | --- | --- |
| `P20-01` | Misrepresenting `priceInr: 0` ("Price to be announced") accessories as ₹0 / free | Detect `priceInr <= 0` in `buildConfigurationSummary()` and set `quotationRequired: true` with explicit `"Final quotation required for selected accessories"` badge |
| `P20-02` | Client-side URL/localStorage tampering injecting fake prices or invalid IDs | Revalidate all `modelId`, `variantId`, `colorwayId`, and `accessoryIds` against `VEHICLES` and `ACCESSORIES` on both client hydration and `POST /api/reservations` |
| `P20-03` | Faking paint colors with CSS filters where finish-specific photography is shared | Render only the actual `finish.image || vehicle.image` from `VEHICLES` and label the finish swatch clearly |
| `P20-04` | Fake checkout or payment confirmation | Preserve non-payment `HELD` / `PROTOTYPE_HELD` reservation workflow; zero payment gateway claims |
| `P20-05` | Breaking existing `/reserve?model=...` or `tests/e2e_routes.mjs` | Keep `/reserve` backward-compatible with `?model=` & `?city=` while adding full `?color=`, `?variant=`, `?acc=`, `?config=` review & handoff |
