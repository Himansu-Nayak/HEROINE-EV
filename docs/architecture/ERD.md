# HEROINE-EV — ENTITY RELATIONSHIP DIAGRAM (ERD)

**Date:** 2026-12-01

```mermaid
erDiagram
  USERS ||--o{ USER_ROLES : has
  ROLES ||--o{ USER_ROLES : assigned
  ROLES ||--o{ ROLE_PERMISSIONS : grants
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : mapped
  USERS ||--o| CUSTOMERS : owns_profile
  CUSTOMERS ||--o{ CUSTOMER_ADDRESSES : has
  VEHICLES ||--o{ VEHICLE_VARIANTS : offers
  VEHICLES ||--o{ VEHICLE_SPECIFICATIONS : defines
  USERS ||--o{ AUDIT_LOGS : triggers

  USERS {
    uuid id PK
    varchar email UK
    varchar phone UK
    varchar status
    timestamptz created_at
    timestamptz updated_at
  }
  CUSTOMERS {
    uuid id PK
    uuid user_id FK,UK
    varchar full_name
    varchar preferred_city
    timestamptz created_at
  }
  VEHICLES {
    uuid id PK
    varchar slug UK
    varchar name
    varchar category
    integer base_price_inr
    integer range_km
  }
  VEHICLE_VARIANTS {
    uuid id PK
    uuid vehicle_id FK
    varchar code UK
    varchar name
    varchar colorway_hex
    integer price_delta_inr
  }
```
