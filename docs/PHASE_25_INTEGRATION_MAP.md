# HEROINE-EV — Phase 25: Integration Map

1. **OTP Purpose & Verification Token Flow:**
   `UnifiedOtpPanel` → `POST /api/auth/otp/send { email, purpose }` → `issueEmailOtp` (binds `email:purpose`) → `POST /api/auth/otp/verify { email, otpCode, purpose }` → `verifyEmailOtp` → returns signed `verificationToken` (`HMAC-SHA256(email|purpose|exp)`).
2. **Reservation & Test-Ride Flow:**
   `/vehicles/configure` → `/reserve` → `POST /api/reservations` (server revalidates configuration + verifies `verificationToken` if supplied + enforces duplicate/idempotency guard → `PROTOTYPE_HELD` / `HELD`).
   `/test-ride/book` → `POST /api/test-rides` (duplicate guard + `verificationToken` check).
3. **Odisha 30-District Service Routing:**
   `/ownership/service/book` → `POST /api/service-bookings` → `routeOdishaServiceRequest()` (`src/lib/operations/service-routing.ts`) → validates district & Odisha PIN (`75xxxx`–`77xxxx`), routes unverified physical coverage to `CENTRAL_ODISHA_OPERATIONS_QUEUE` with honest `physicalCoverageStatus`.
