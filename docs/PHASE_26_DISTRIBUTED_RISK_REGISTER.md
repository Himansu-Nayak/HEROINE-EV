# HEROINE-EV — Phase 26: Distributed Risk Register

| Risk ID | Failure Mode | Mitigation in Phase 26 | Residual Risk |
| --- | --- | --- | --- |
| R26-01 | OTP verification token replay across restarts/instances | `otp_verification_grants` table + atomic `consumeOtpVerificationToken` | None when PostgreSQL is configured |
| R26-02 | Duplicate reservation/test-ride under concurrent requests | `uq_api_res_active_lock` & `uq_api_ride_active_lock` unique constraints | None |
| R26-03 | Idempotency key reused with mutated payload | Canonical SHA-256 `request_fingerprint` check -> `409 Conflict` | None |
| R26-04 | Email outage leaving reservation state ambiguous | Transactional `notification_outbox` decouples booking commit from delivery | Mock transport active until owner supplies Resend key |
| R26-05 | Worker crash mid-outbox-processing | Lease timeout (`claimed_at < now - leaseMs`) recovers stale `PROCESSING` rows | None |
| R26-06 | Stale admin/ops overwrite on service ticket | Optimistic `version` check + `SELECT FOR UPDATE` | None |
