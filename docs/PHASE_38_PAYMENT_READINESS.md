# PHASE 38 — PAYMENT READINESS AUDIT

- **Current Branch (`feat/heroine-pr1-security-functional-remediation`):** Reservations create non-payment allocation holds (`status = 'HELD'`). No live payment collection or fake payment success exists.
- **Stacked Commerce Branch (`feat/heroine-commerce-payment-lifecycle` / `feat/heroine-transaction-integrity-reliability` `V11__phase21_commerce_orders_payments.sql`):** Implements typed orders, payment lifecycle, Razorpay/Cashfree webhook signature verification, replay protection, and fail-closed behavior when credentials are missing.
- **Status:** **BLOCKED (OWNER APPROVAL & MERCHANT CREDENTIALS REQUIRED)** — Payment gateway selection (Razorpay / Cashfree / PhonePe PG V2), KYC onboarding, and Veloce Urban pricing confirmation (`₹1,14,900` vs `₹1,19,900`) must be completed before sandbox/live activation.
