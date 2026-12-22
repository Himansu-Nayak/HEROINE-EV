# HEROINE-EV — Phase 22: Risk Register

| Risk ID | Risk | Status / Mitigation |
| --- | --- | --- |
| `P22-01` | Silently selecting a payment provider without owner approval | Halted provider-specific sandbox implementation and surfaced explicit owner decision |
| `P22-02` | Activating checkout while accessory prices are `Price to be announced` | `calculateAuthoritativePricing()` enforces `quotationRequired: true` and blocks payment (`422`) |
| `P22-03` | H2 test passing while real PostgreSQL rejects `V11` DDL/constraints | Executed real local `PostgreSQL 17.8` validation of `V11` tables, FKs, unique indexes, and `FOR UPDATE` row locking |
| `P22-04` | Sending payment confirmation email before server verification | Resend `payment-receipt` guard (`paymentVerified: true`) and server webhook verification required |
