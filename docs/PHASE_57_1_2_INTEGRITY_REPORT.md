# HEROINE-EV — Phase 57.1.2 Integrity Report

**Branch:** `feat/phase57-serialized-vehicle-inventory` (PR #11)  
**Starting SHA:** `3304368777613a0f1fab9182687dfc37f568be7a`  
**Production Flyway Baseline:** `V16` (`V17` unapplied in production)

---

## 1. Bugs Found & Root Causes

1. **`RETURNED` Stock Classification Gap**: `RETURNED` incremented `qc_hold_qty +1` on transition, but `applyQualityAction` and `reconcile()` did not treat `RETURNED` as a QC-hold bucket. Fixed via `QC_BUCKET_STATUSES = Set.of("RECEIVED", "QC_PENDING", "QC_HOLD", "RETURNED")` across `applyQualityAction`, `transitionStatus`, and `reconcile()`.
2. **Unsupported Phase 57.1 Transitions**: `ALLOWED_TRANSITIONS` previously allowed manual jumps to `IN_TRANSIT` and `DEALER_RECEIVED`, and unreferenced `SOLD`/`DELIVERED`. Removed `IN_TRANSIT`/`DEALER_RECEIVED` until partner logistics Phase 57.2 (and in Phase 57.1.3 disabled direct manual `SOLD`/`DELIVERED` transitions pending sales-order/delivery workflows).
3. **Demo Stock Imbalance in `V17`**: Seeded `demo_stock_balances` had `on_hand_qty=14, reserved_qty=2` while only 2 demo scooters were seeded. Aligned `V17` demo stock (`on_hand=2, qc_hold=1, available=1`) + added `demo_qty` column (`available = on_hand - reserved - damaged - qc_hold - demo_qty`).
4. **Optional SKU on Registration**: `sku_id` was nullable. Made `sku_id NOT NULL` in `V17` and enforced active `VEHICLE` `serial_tracked = TRUE` SKU validation.
5. **History Mutability**: `ON DELETE RESTRICT` alone did not block individual `DELETE`/`UPDATE` on history rows. Added `SerializedHistoryImmutabilityGuard` (and Flyway `V17_1__SerializedHistoryImmutabilityTriggers` in Phase 57.1.3) installing PostgreSQL `BEFORE UPDATE OR DELETE` triggers on `serialized_vehicle_history`, `serialized_vehicle_components`, and `demo_workspace` equivalents.

---

## 2. Supported Lifecycle-to-Stock Matrix

| Status | `on_hand` | `qc_hold` | `reserved` | `damaged` | `demo_qty` | `available` | Custody / Ownership |
|---|---|---|---|---|---|---|---|
| `RECEIVED` / `QC_PENDING` / `QC_HOLD` / `RETURNED` | `1` | `1` | `0` | `0` | `0` | `0` | `WAREHOUSE` / `COMPANY_OWNED` or `CONSIGNMENT` |
| `AVAILABLE` (`PASSED` only) | `1` | `0` | `0` | `0` | `0` | `1` | `WAREHOUSE` / preserved |
| `RESERVED` / `ALLOCATED` | `1` | `0` | `1` | `0` | `0` | `0` | `WAREHOUSE` / preserved |
| `DEMO` | `1` | `0` | `0` | `0` | `1` | `0` | `WAREHOUSE` / preserved |
| `DAMAGED` / `SERVICE_HOLD` | `1` | `0` | `0` | `1` | `0` | `0` | `WAREHOUSE` / preserved |
| `SOLD` / `DELIVERED` / `RETIRED` | `0` | `0` | `0` | `0` | `0` | `0` | Terminal / handover ref required for `SOLD`/`DELIVERED` |

Invariant: `on_hand_qty == available + reserved_qty + damaged_qty + qc_hold_qty + demo_qty`.
