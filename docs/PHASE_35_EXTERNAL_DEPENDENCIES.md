# PHASE 35 — EXTERNAL DEPENDENCIES & OWNER APPROVALS

| Dependency | Current State | Classification | Required Owner Action |
|---|---|---|---|
| **Veloce Urban Base Price** | `V3` DB: `₹1,14,900` vs Frontend `src/data/vehicles.ts`: `₹1,19,900` | **BLOCKED (OWNER DECISION)** | Confirm authoritative INR price and unify `V3`/catalog + frontend. |
| **Payment Gateway (Razorpay / Cashfree / PhonePe PG V2)** | Disabled / fail-closed | **BLOCKED (OWNER APPROVAL)** | Select provider, complete KYC/merchant onboarding, supply sandbox/live keys. |
| **Live Transactional Email (Resend)** | Local SMTP sink verified; live Resend key/webhook round-trip blocked | **BLOCKED (OWNER CREDENTIALS)** | Supply valid `RESEND_API_KEY`, verified domain, and reachable HTTPS webhook endpoint. |
| **Live SMS / WhatsApp DLT** | Disabled / not activated | **BLOCKED (OWNER APPROVAL)** | Complete Indian DLT entity/template approval and supply provider credentials. |
| **GitHub PR Merges & Production Deploy** | PR #1, #2, #3 open; release frozen | **BLOCKED (OWNER AUTHORIZATION)** | Approve sequential merge: PR #1 → PR #3 → PR #2, then authorize deployment. |
