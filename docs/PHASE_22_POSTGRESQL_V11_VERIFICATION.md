# HEROINE-EV — Phase 22: Real PostgreSQL V11 Verification

- **Database Engine:** Local `PostgreSQL 17.8` (`HEROINE-EV` on `127.0.0.1:5432`)
- **Flyway History:** `1:true,2:true,3:true,4:true,5:true,6:true,7:true,8:true,9:true,10:true,11:true`
- **Verified Constraints & Concurrency (Non-Destructive Transaction + Rollback):**
  - Inserted and verified all 10 `V11` tables (`vehicle_orders`, `order_items`, `order_price_snapshots`, `payments`, `payment_attempts`, `payment_webhook_events`, `refunds`, `refund_transactions`, `order_status_history`, `payment_reconciliation_records`).
  - Verified `uq_payment_attempts_idem` rejects duplicate `idempotency_key`.
  - Verified `uq_payment_webhook_provider_event` rejects duplicate `(provider, event_id)`.
  - Verified optimistic locking (`UPDATE vehicle_orders ... WHERE version = 0` -> `1` row updated, second attempt `0` rows).
  - Verified pessimistic row lock (`SELECT id FROM payments WHERE id = $1 FOR UPDATE`).
- **Result:** `REAL_LOCAL_PG_V11_VERIFICATION=ALL_PASSED`
