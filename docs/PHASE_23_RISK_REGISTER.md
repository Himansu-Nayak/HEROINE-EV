# HEROINE-EV — Phase 23: Risk Register

| Risk ID | Risk | Mitigation |
| --- | --- | --- |
| `O23-01` | Cross-dealer data leak via browser-supplied `dealerId` | `canAccessDealerRecord()` enforces server-derived `principal.dealerId` match; global admins bypass only with explicit `GLOBAL_DEALER_SCOPE` permission |
| `O23-02` | Fabricated revenue or inventory stock shown in dashboards | Revenue analytics explicitly separate `HELD` reservation value from `Captured Revenue (Not Yet Available)`; inventory defaults to unverified `0` stock |
| `O23-03` | Dealer or admin UI marking `HELD` reservations `PAID` | Payment transitions remain strictly locked to verified gateway webhooks (`Phase 21`) |
| `O23-04` | Sensitive PII exposure in operational tables | `maskEmail` and `maskPhone` applied by default for operational views |
