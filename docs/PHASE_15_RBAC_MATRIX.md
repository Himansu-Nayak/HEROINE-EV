# HEROINE-EV — PHASE 15 RBAC MATRIX

**Date:** 2026-12-01

| Permission | `CUSTOMER` | `DEALER_ADMIN` | `ADMIN` |
|---|---|---|---|
| `USER_READ_SELF` | ✅ | — | ✅ |
| `USER_UPDATE_SELF` | ✅ | — | ✅ |
| `CUSTOMER_PROFILE_READ` | ✅ | — | ✅ |
| `CUSTOMER_PROFILE_UPDATE` | ✅ | — | ✅ |
| `CUSTOMER_ADDRESS_READ` | ✅ | — | ✅ |
| `CUSTOMER_ADDRESS_WRITE` | ✅ | — | ✅ |
| `VEHICLE_READ` | ✅ | — | ✅ |
| `ADMIN_USER_READ` | — | — | ✅ |
| `ADMIN_USER_UPDATE` | — | — | ✅ |
| `ADMIN_USER_DISABLE` | — | — | ✅ |
| `ADMIN_ROLE_MANAGE` | — | — | ✅ |
| `ADMIN_AUDIT_READ` | — | — | ✅ |

Public registration strictly assigns `CUSTOMER` only; client-supplied roles are ignored/rejected.
