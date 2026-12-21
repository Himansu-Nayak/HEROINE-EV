# HEROINE-EV — Phase 53.6 Concurrency & Data Integrity

**Date:** 22 December 2026

- Verified on **real PostgreSQL 17.8** using `ExecutorService` + `CountDownLatch`:
  - Initial `available_qty = 10`
  - Thread 1: `adjust(+5)` | Thread 2: `adjust(+7)` (released simultaneously)
  - `InventoryService.adjust` acquires `PESSIMISTIC_WRITE` row lock (`findByIdForUpdate`) alongside `@Version` optimistic lock column.
  - Final persisted `available_qty = 22` (**0 lost updates**).
  - Final `inventory_movements` count = `3` (1 initial + 2 adjustments; no mutation/delete endpoints exist).
