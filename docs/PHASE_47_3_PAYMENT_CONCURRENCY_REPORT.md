# Phase 47.3 — Payment Webhook Concurrency and Settlement Verification

**Baseline:** `feat/phase47-controlled-baseline-recovery` at `06c45a1e311e342ade3a6b3744984ca7a80723d1`

**Result:** Webhook signature/idempotency `VERIFIED`; payment settlement `NOT IMPLEMENTED / BLOCKED`

## Inspected implementation

- `src/app/api/commerce/webhooks/payment/route.ts:14-35` writes verified webhook metadata inside a PostgreSQL transaction and relies on the unique `(provider, event_id)` constraint with `ON CONFLICT DO NOTHING`.
- `src/app/api/commerce/webhooks/payment/route.ts:68-88` verifies Razorpay HMAC signatures and rejects an invalid signature with HTTP 401. The Cashfree path also verifies its signature and timestamp window (`:96-123`).
- The route acknowledges a valid delivery after writing the webhook-event ledger. It does not load or update a payment, order, booking, or refund record. The synthetic payment and order remained `INITIATED` and `HOLD_PENDING` after a `payment.captured` event.
- `src/lib/commerce/gateway-adapter.ts:117-135` fails closed. It returns a blocked result even when provider credentials are detected until a live sandbox API adapter is activated. No provider credentials or live provider were used.
- V11 defines payments, attempts, refunds, refund transactions, and reconciliation tables, but schema presence is not an implemented settlement/refund workflow.

## Isolated concurrency test

Against the populated but disposable PostgreSQL V13 test database, a synthetic order/payment pair was created and removed by exact test identifiers. A temporary random webhook secret existed only in the test process environment. Sixteen simultaneous requests carried the same valid Razorpay HMAC and event id:

- 16 HTTP 200 verified acknowledgements.
- Exactly 1 new webhook-event row.
- 15 responses marked duplicate.
- An invalid signature returned HTTP 401 and created no event row.
- The synthetic payment remained `INITIATED`; the order remained `HOLD_PENDING`.
- The synthetic order, payment, and webhook rows were removed after the check.

This confirms database-enforced event deduplication under concurrent delivery. It does not verify a settlement implementation because the inspected route does not perform one.

## Unverified or unavailable payment workflows

| Workflow | Status | Reason |
|---|---|---|
| Duplicate/concurrent webhook ledger insertion | **VERIFIED** | 16-request PostgreSQL concurrency exercise passed |
| Invalid webhook signature rejection | **VERIFIED** | HTTP 401; no event persisted |
| Concurrent payment state updates | **NOT IMPLEMENTED** | No state-update path is called by this webhook route |
| Payment-to-order settlement consistency | **BLOCKED / NOT IMPLEMENTED** | Valid events do not update payment/order status |
| Duplicate settlement attempts | **NOT IMPLEMENTED** | No settlement operation to exercise |
| Failed payment recovery | **NOT IMPLEMENTED** | No provider status transition workflow verified |
| Refund consistency or live refund | **BLOCKED** | No end-to-end refund service/provider adapter verified; no live payment used |
| Real or sandbox payment | **NOT RUN** | Explicitly excluded; gateway initiation remains fail-closed |

Do not treat the webhook response field `processing_status='PROCESSED'` as evidence that settlement is complete. Keep actual payment collection disabled until an owner-approved provider adapter, verified settlement workflow, and regression suite exist.
