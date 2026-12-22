# HEROINE-EV — CONCEPTUAL DOMAIN MODEL

**Date:** 2026-12-01

## 25 Business Domains Grouped by Implementation Horizon

### A. Phase 14 Foundation Tables (Implemented Now)
1. **Identity:** `users`, `roles`, `permissions`, `user_roles`, `role_permissions`
2. **Customers:** `customers`, `customer_addresses`
3. **Vehicles / Variants / Specs:** `vehicles`, `vehicle_variants`, `vehicle_specifications`
4. **Audit:** `audit_logs`

### B. Core Business Tables (Phase 15–16)
5. **Dealers / Locations / Inventory:** `dealers`, `dealer_locations`, `dealer_inventory`
6. **Test Rides:** `test_ride_bookings`
7. **Reservations / Orders / Payments:** `reservations`, `orders`, `payments`
8. **Ownership / Service / Service Centers / Roadside:** `customer_vehicles`, `service_centers`, `service_bookings`, `warranty_claims`, `roadside_dispatches`

### C. Operational & Engagement Tables (Phase 17+, Deferred)
9. **CRM, Support, Careers, Marketing, CMS, Notifications, Administration, Analytics:** `crm_leads`, `support_tickets`, `career_applications`, `newsletter_subscribers`, `cms_articles`, `notifications`, `admin_actions`, `telemetry_events`
