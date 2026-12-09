# HEROINE-EV — Phase 21: Order & Payment Architecture

## 1. Authoritative Pricing Engine (`src/lib/commerce/pricing-authority.ts`)
- Single source of truth derived from `CONFIGURATOR_VEHICLES` & `CONFIGURATOR_ACCESSORIES`.
- Distinguishes:
  - **Verified Base Price** (`vehicle.priceInr`)
  - **Accessory Prices** (flagged `priceVerified: false` / `quotationRequired: true` when `priceInr <= 0`)
  - **Applicable Tax / Delivery / Booking Deposit** (only applied when confirmed; never invented)
  - **Payment Eligibility Gate:** `paymentEligible: false` whenever `quotationRequired === true` or no gateway provider is configured.

## 2. PostgreSQL + Flyway `V11__phase21_commerce_orders_payments.sql`
- `vehicle_orders` (unique `order_ref`, `reservation_id` FK, `user_id`, `dealer_id`, `status`, `currency='INR'`, `pricing_complete`, `subtotal_inr`, `tax_inr`, `total_payable_inr`, `version` optimistic lock)
- `order_items` (`order_id`, `item_type`, `item_code`, `title`, `quantity`, `unit_price_inr`, `price_verified`)
- `order_price_snapshots` (`order_id`, `config_ref`, `snapshot_json`, `quotation_required`)
- `payments` (`order_id`, unique `payment_ref`, `provider`, `provider_order_id`, `provider_payment_id`, `amount_inr`, `currency`, `status`)
- `payment_attempts` (`payment_id`, `attempt_number`, unique `idempotency_key`, `status`, `gateway_session_id`)
- `payment_webhook_events` (unique `(provider, event_id)`, `signature_verified`, `raw_payload_hash`, `processing_status`)
- `refunds` (`payment_id`, unique `refund_ref`, `amount_inr`, `reason`, `status`, `requested_by_user_id`)
- `refund_transactions` (`refund_id`, `provider_refund_id`, `status`)
- `order_status_history` (`order_id`, `from_status`, `to_status`, `actor_user_id`, `reason`)
- `payment_reconciliation_records` (`order_id`, `payment_id`, `discrepancy_type`, `resolution_status`)
