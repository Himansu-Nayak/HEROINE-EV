# PHASE 42 — RBAC MATRIX

| Role | Self Profile & Bookings (`/api/v1/account/*`) | Admin Leads/Reservations (`/api/v1/admin/*`) | Platform User Admin (`/api/v1/admin/users`) |
|---|---|---|---|
| **Anonymous** | `401 Unauthorized` | `401 Unauthorized` | `401 Unauthorized` |
| **CUSTOMER** | `200 OK` (own records only) | `403 Forbidden` | `403 Forbidden` |
| **DEALER_ADMIN** | `200 OK` (own records only) | `403 Forbidden` (without `ADMIN_USER_*`) | `403 Forbidden` |
| **ADMIN / SUPER_ADMIN** | `200 OK` | `200 OK` | `200 OK` |
