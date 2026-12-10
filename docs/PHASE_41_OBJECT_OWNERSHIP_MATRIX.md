# PHASE 41 — OBJECT OWNERSHIP MATRIX

| Resource / Endpoint | Owner (`CUSTOMER A`) | Other (`CUSTOMER B`) | `DEALER_ADMIN` | `ADMIN` |
|---|---|---|---|---|
| `GET /api/v1/account/reservations` | Sees own reservations (`200`) | Sees `0` of A's (`200`) | Own only (`200`) | Own only (`200`) |
| `PUT /api/v1/account/profile` | Updates own profile (`200`) | Cannot target A's ID | Updates own (`200`) | Updates own (`200`) |
| `PATCH /api/v1/admin/reservations/{id}/status` | `403 Forbidden` | `403 Forbidden` | `ADMIN_USER_UPDATE` required | `200 OK` |
| `GET /api/v1/admin/leads/{id}` | `403 Forbidden` | `403 Forbidden` | `ADMIN_USER_READ` required | `200 OK` |
| `GET /api/v1/admin/users` | `403 Forbidden` | `403 Forbidden` | `403 Forbidden` | `200 OK` |
