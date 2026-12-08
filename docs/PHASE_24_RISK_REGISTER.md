# HEROINE-EV — Phase 24: Risk Register

| Risk ID | Risk | Mitigation |
| --- | --- | --- |
| `O24-01` | Claiming physical dealerships or service centres in all 30 Odisha districts without verified addresses | All 30 districts mark `digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE'` while physical coverage is honestly labeled `SERVICE_COVERAGE_UNVERIFIED` / `COMING_SOON` until owner verification |
| `O24-02` | Misrepresenting PIB Dec 2025 Odisha charging installation count (`606` total: `165` fast, `441` slow) as live operational telemetry | Clearly attribute source (`PIB Press Release PRID=2204635, 16 Dec 2025` & `odishatransport.gov.in/evmapping`), mark status/timestamps honestly, and never fabricate coordinates or live uptime |
| `O24-03` | Sending SMS OTP through Resend or unregistered DLT routes | Separate `sms-otp-adapter.ts` enforcing TRAI DLT fields (`entityId`, `headerId`, `templateId`) and failing closed until owner configures an approved Indian SMS provider |
| `O24-04` | Blocking emergency roadside assistance behind OTP | Preserve immediate roadside dispatch submission on `/ownership/roadside` without mandatory pre-submit OTP block |
| `O24-05` | Breaking existing `tests/e2e_routes.mjs` routes (`/dealers/indiranagar`, `/dealers/koramangala`) | Keep dynamic `/dealers/[slug]` and `/dealers/indiranagar` returning HTTP `200` while centering `/dealers` and primary regional UX on Odisha |
