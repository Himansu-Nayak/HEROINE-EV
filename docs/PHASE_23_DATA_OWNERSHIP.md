# HEROINE-EV — Phase 23: Data Ownership & Isolation

- **Customer Records:** Owned by `user_id`; personal account routes (`/account/*`) enforce `principal.userId()` ownership. Operational lists mask phone/email (`maskPhone`, `maskEmail`) unless elevated permission is held.
- **Dealer Records:** Scoped by `dealer_id` via `dealer_users` mapping. Dealer roles (`DEALER_OWNER`, `DEALER_ADMIN`, `DEALER_MANAGER`, `DEALER_SALES_EXECUTIVE`) may only access records where `record.dealerId === principal.dealerId`. Cross-dealer queries are rejected server-side.
- **Payment Statuses:** Controlled exclusively by verified gateway webhooks and server-side state machine (`Phase 21`); neither dealers nor admin UI buttons may mark `HELD` reservations as `PAID`.
