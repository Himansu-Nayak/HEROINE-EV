# HEROINE-EV — PHASE 15 FRONTEND QA

**Date:** 2026-12-01  
**Browser:** Headless Chrome `158` CDP (`scratch/p15_cdp_check.mjs`)

- `/account/login` (`1440px`, `390px`): `ox: false`, `h1: "Aura Portal Sign In"`
- `/account/register` (`1440px`, `390px`): `ox: false`, `h1: "Create HEROINE-EV Account"`
- `/account/verify-email` (`1440px`, `390px`): `ox: false`, `h1: "Verify Your Email"`
- `/account/forgot-password` (`1440px`, `390px`): `ox: false`, `h1: "Forgot Password"`
- `/account/reset-password` (`1440px`, `390px`): `ox: false`, `h1: "Reset Password"`
- **Route Protection:** Unauthenticated `http://localhost:3000/account` automatically redirected to `/account/login?next=%2Faccount` without exposing private portal data.
