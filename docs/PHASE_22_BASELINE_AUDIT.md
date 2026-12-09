# HEROINE-EV — Phase 22: Baseline Audit

**Branch:** `feat/heroine-payment-gateway-sandbox`  
**Base Commit:** `4cd4e55043c8e429a61a3c4093454c5f3e82638f` (`feat/heroine-commerce-payment-lifecycle`)

## 1. Environment Variable Presence (Boolean Only)
| Variable | Present |
| --- | --- |
| `RAZORPAY_KEY_ID` | `false` |
| `RAZORPAY_KEY_SECRET` | `false` |
| `RAZORPAY_WEBHOOK_SECRET` | `false` |
| `CASHFREE_APP_ID` | `false` |
| `CASHFREE_SECRET_KEY` | `false` |
| `PHONEPE_MERCHANT_ID` | `false` |
| `PHONEPE_SALT_KEY` | `false` |
| `RESEND_API_KEY` | `false` |
| `DATABASE_URL` | `false` |

## 2. Repository Commerce & Email Baseline
- **Phase 21 Commerce Core:** `src/lib/commerce/` (`pricing-authority.ts`, `state-machine.ts`, `gateway-adapter.ts`, `reconciliation.ts`), `/api/commerce/*`, and Flyway `V11__phase21_commerce_orders_payments.sql` are present and verified (`37/37` tests, `24/24` Maven tests).
- **Resend Email Infrastructure:** Already present on this branch ancestry (`src/lib/email/*`, `V10__resend_persistence_hardening.sql`), so no branch cherry-pick is needed.
- **Blocking Boundary:** No payment gateway has been selected or configured by the owner yet; live sandbox checkout and webhook round-trip remain **BLOCKED**.
