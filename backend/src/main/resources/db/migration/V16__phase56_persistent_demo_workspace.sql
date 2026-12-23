-- V16: Phase 56 Persistent Isolated Demo Workspace Schema
-- All demo mutations and queries are strictly confined to demo_workspace.* tables.

CREATE SCHEMA IF NOT EXISTS demo_workspace;

CREATE TABLE demo_workspace.demo_accounts (
    id             UUID PRIMARY KEY,
    code           VARCHAR(24)  NOT NULL UNIQUE,
    name           VARCHAR(160) NOT NULL,
    account_type   VARCHAR(32)  NOT NULL,
    sub_type       VARCHAR(48)  NOT NULL,
    normal_balance VARCHAR(16)  NOT NULL,
    is_system      BOOLEAN      NOT NULL DEFAULT FALSE,
    active         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_journals (
    id                  UUID PRIMARY KEY,
    journal_number      VARCHAR(48)  NOT NULL UNIQUE,
    posting_date        DATE         NOT NULL,
    period_code         VARCHAR(16)  NOT NULL,
    source_type         VARCHAR(48)  NOT NULL,
    reference           VARCHAR(120),
    description         VARCHAR(400) NOT NULL,
    status              VARCHAR(24)  NOT NULL DEFAULT 'POSTED',
    reversed_journal_id UUID,
    created_by          UUID,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_journal_lines (
    id               UUID PRIMARY KEY,
    journal_id       UUID         NOT NULL REFERENCES demo_workspace.demo_journals(id) ON DELETE CASCADE,
    account_code     VARCHAR(24)  NOT NULL,
    account_name     VARCHAR(160) NOT NULL,
    account_type     VARCHAR(32)  NOT NULL,
    debit_paise      BIGINT       NOT NULL DEFAULT 0,
    credit_paise     BIGINT       NOT NULL DEFAULT 0,
    cost_centre_code VARCHAR(32),
    description      VARCHAR(240)
);

CREATE TABLE demo_workspace.demo_cost_centres (
    id          UUID PRIMARY KEY,
    code        VARCHAR(32)  NOT NULL UNIQUE,
    name        VARCHAR(160) NOT NULL,
    description VARCHAR(400)
);

CREATE TABLE demo_workspace.demo_inception_expenses (
    id                  UUID PRIMARY KEY,
    entry_number        VARCHAR(48)  NOT NULL UNIQUE,
    expense_date        DATE         NOT NULL,
    vendor_name         VARCHAR(160) NOT NULL,
    description         VARCHAR(400) NOT NULL,
    category            VARCHAR(64)  NOT NULL,
    cost_centre_code    VARCHAR(32)  NOT NULL,
    amount_paise        BIGINT       NOT NULL,
    payment_source      VARCHAR(80)  NOT NULL,
    invoice_ref         VARCHAR(120) NOT NULL,
    verification_status VARCHAR(32)  NOT NULL DEFAULT 'PENDING',
    journal_entry_id    UUID,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_capital_entries (
    id               UUID PRIMARY KEY,
    entry_number     VARCHAR(48)  NOT NULL UNIQUE,
    entry_date       DATE         NOT NULL,
    capital_type     VARCHAR(48)  NOT NULL,
    source_name      VARCHAR(160) NOT NULL,
    amount_paise     BIGINT       NOT NULL,
    notes            VARCHAR(400),
    journal_entry_id UUID,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_budgets (
    id                   UUID PRIMARY KEY,
    budget_name          VARCHAR(160) NOT NULL,
    period_code          VARCHAR(24)  NOT NULL,
    cost_centre_code     VARCHAR(32)  NOT NULL,
    account_code         VARCHAR(24)  NOT NULL,
    account_name         VARCHAR(160) NOT NULL,
    scenario             VARCHAR(32)  NOT NULL,
    budget_paise         BIGINT       NOT NULL,
    actual_paise         BIGINT       NOT NULL DEFAULT 0,
    is_forecast_estimate BOOLEAN      NOT NULL DEFAULT TRUE,
    notes                VARCHAR(400),
    created_at           TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_warehouses (
    id             UUID PRIMARY KEY,
    code           VARCHAR(32)  NOT NULL UNIQUE,
    name           VARCHAR(160) NOT NULL,
    city           VARCHAR(80)  NOT NULL,
    state          VARCHAR(80)  NOT NULL,
    warehouse_type VARCHAR(32)  NOT NULL,
    active         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_skus (
    id                UUID PRIMARY KEY,
    sku_code          VARCHAR(48)  NOT NULL UNIQUE,
    name              VARCHAR(160) NOT NULL,
    category          VARCHAR(48)  NOT NULL,
    unit_cost_paise   BIGINT       NOT NULL,
    selling_price_paise BIGINT     NOT NULL,
    tax_rate_bps      INT          NOT NULL DEFAULT 500,
    reorder_threshold INT          NOT NULL DEFAULT 5,
    serial_tracked    BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_stock_balances (
    id           UUID PRIMARY KEY,
    warehouse_id UUID NOT NULL REFERENCES demo_workspace.demo_warehouses(id) ON DELETE CASCADE,
    sku_id       UUID NOT NULL REFERENCES demo_workspace.demo_skus(id) ON DELETE CASCADE,
    on_hand_qty  INT  NOT NULL DEFAULT 0,
    reserved_qty INT  NOT NULL DEFAULT 0,
    damaged_qty  INT  NOT NULL DEFAULT 0,
    updated_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (warehouse_id, sku_id)
);

CREATE TABLE demo_workspace.demo_stock_movements (
    id             UUID PRIMARY KEY,
    warehouse_code VARCHAR(32)  NOT NULL,
    sku_code       VARCHAR(48)  NOT NULL,
    movement_type  VARCHAR(32)  NOT NULL,
    delta_on_hand  INT          NOT NULL,
    delta_reserved INT          NOT NULL DEFAULT 0,
    delta_damaged  INT          NOT NULL DEFAULT 0,
    reason         VARCHAR(240) NOT NULL,
    actor_id       UUID,
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_suppliers (
    id                UUID PRIMARY KEY,
    code              VARCHAR(32)  NOT NULL UNIQUE,
    name              VARCHAR(160) NOT NULL,
    contact_name      VARCHAR(120),
    email             VARCHAR(180),
    phone             VARCHAR(32),
    gstin             VARCHAR(32),
    payment_terms_days INT         NOT NULL DEFAULT 30,
    status            VARCHAR(24)  NOT NULL DEFAULT 'ACTIVE',
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_purchase_orders (
    id               UUID PRIMARY KEY,
    po_number        VARCHAR(48) NOT NULL UNIQUE,
    supplier_name    VARCHAR(160) NOT NULL,
    warehouse_code   VARCHAR(32)  NOT NULL,
    status           VARCHAR(24)  NOT NULL DEFAULT 'DRAFT',
    total_paise      BIGINT       NOT NULL,
    tax_paise        BIGINT       NOT NULL DEFAULT 0,
    journal_entry_id UUID,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_invoices (
    id               UUID PRIMARY KEY,
    invoice_number   VARCHAR(48)  NOT NULL UNIQUE,
    invoice_type     VARCHAR(24)  NOT NULL,
    party_type       VARCHAR(32)  NOT NULL,
    party_name       VARCHAR(160) NOT NULL,
    subtotal_paise   BIGINT       NOT NULL,
    tax_paise        BIGINT       NOT NULL DEFAULT 0,
    total_paise      BIGINT       NOT NULL,
    paid_paise       BIGINT       NOT NULL DEFAULT 0,
    status           VARCHAR(24)  NOT NULL DEFAULT 'ISSUED',
    due_date         DATE         NOT NULL,
    journal_entry_id UUID,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_distributors (
    id                  UUID PRIMARY KEY,
    code                VARCHAR(32)  NOT NULL UNIQUE,
    name                VARCHAR(160) NOT NULL,
    territory_state     VARCHAR(80)  NOT NULL,
    territory_districts VARCHAR(240) NOT NULL,
    contact_email       VARCHAR(180),
    phone               VARCHAR(32),
    credit_limit_paise  BIGINT       NOT NULL DEFAULT 0,
    active              BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_dealers (
    id              UUID PRIMARY KEY,
    slug            VARCHAR(80)  NOT NULL UNIQUE,
    name            VARCHAR(160) NOT NULL,
    city            VARCHAR(80)  NOT NULL,
    address         VARCHAR(240) NOT NULL,
    phone           VARCHAR(32),
    operating_hours VARCHAR(120) NOT NULL,
    flagship        BOOLEAN      NOT NULL DEFAULT FALSE,
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_crm_leads (
    id                       UUID PRIMARY KEY,
    dealer_id                UUID REFERENCES demo_workspace.demo_dealers(id),
    source                   VARCHAR(48)  NOT NULL,
    topic                    VARCHAR(160) NOT NULL,
    full_name                VARCHAR(120) NOT NULL,
    email                    VARCHAR(180) NOT NULL,
    phone                    VARCHAR(32),
    city                     VARCHAR(80),
    message                  VARCHAR(1000) NOT NULL,
    status                   VARCHAR(32)  NOT NULL DEFAULT 'NEW',
    assigned_to_user_id      UUID,
    interested_vehicle_slug  VARCHAR(80),
    notes_count              INT          NOT NULL DEFAULT 0,
    last_activity_at         TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_at               TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_crm_lead_notes (
    id          UUID PRIMARY KEY,
    lead_id     UUID NOT NULL REFERENCES demo_workspace.demo_crm_leads(id) ON DELETE CASCADE,
    author_id   UUID,
    author_name VARCHAR(120) NOT NULL,
    note_type   VARCHAR(32)  NOT NULL,
    content     VARCHAR(1000) NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_reservations (
    id                UUID PRIMARY KEY,
    reservation_code  VARCHAR(48)  NOT NULL UNIQUE,
    vehicle_slug      VARCHAR(80)  NOT NULL,
    vehicle_name      VARCHAR(120) NOT NULL,
    colorway_slug     VARCHAR(80)  NOT NULL,
    city              VARCHAR(80)  NOT NULL,
    full_name         VARCHAR(120) NOT NULL,
    email             VARCHAR(180) NOT NULL,
    status            VARCHAR(32)  NOT NULL DEFAULT 'HELD',
    hold_expires_at   TIMESTAMP WITH TIME ZONE,
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_test_rides (
    id           UUID PRIMARY KEY,
    pass_code    VARCHAR(48)  NOT NULL UNIQUE,
    vehicle_slug VARCHAR(80)  NOT NULL,
    vehicle_name VARCHAR(120) NOT NULL,
    city         VARCHAR(80)  NOT NULL,
    slot_date    DATE         NOT NULL,
    slot_time    VARCHAR(32)  NOT NULL,
    full_name    VARCHAR(120) NOT NULL,
    email        VARCHAR(180) NOT NULL,
    status       VARCHAR(32)  NOT NULL DEFAULT 'SCHEDULED',
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_audit_logs (
    id          UUID PRIMARY KEY,
    actor_id    UUID,
    action      VARCHAR(80)  NOT NULL,
    entity_type VARCHAR(64)  NOT NULL,
    entity_id   VARCHAR(80),
    request_id  VARCHAR(64),
    summary     VARCHAR(400) NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Seed clearly labeled initial synthetic demo workspace data
INSERT INTO demo_workspace.demo_accounts (id, code, name, account_type, sub_type, normal_balance, is_system) VALUES
('00000000-0000-4000-8000-00000000d101', '1010', 'DEMO Cash & Bank (Sandbox)', 'ASSET', 'CURRENT_ASSET', 'DEBIT', TRUE),
('00000000-0000-4000-8000-00000000d102', '1200', 'DEMO Inventory - EV Fleet', 'ASSET', 'CURRENT_ASSET', 'DEBIT', TRUE),
('00000000-0000-4000-8000-00000000d103', '1100', 'DEMO Accounts Receivable', 'ASSET', 'CURRENT_ASSET', 'DEBIT', TRUE),
('00000000-0000-4000-8000-00000000d104', '2010', 'DEMO Accounts Payable', 'LIABILITY', 'CURRENT_LIABILITY', 'CREDIT', TRUE),
('00000000-0000-4000-8000-00000000d105', '3010', 'DEMO Seed Capital', 'EQUITY', 'EQUITY', 'CREDIT', TRUE),
('00000000-0000-4000-8000-00000000d106', '4010', 'DEMO Vehicle Sales Revenue', 'INCOME', 'OPERATING_REVENUE', 'CREDIT', TRUE),
('00000000-0000-4000-8000-00000000d107', '5010', 'DEMO Cost of Vehicles Sold', 'EXPENSE', 'COGS', 'DEBIT', TRUE),
('00000000-0000-4000-8000-00000000d108', '5100', 'DEMO Operating Expenses', 'EXPENSE', 'OPEX', 'DEBIT', TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO demo_workspace.demo_cost_centres (id, code, name, description) VALUES
('00000000-0000-4000-8000-00000000d201', 'DEMO-OPS', 'DEMO Odisha Operations', 'DEMO DATA — NOT ACTUAL COMPANY FINANCIALS'),
('00000000-0000-4000-8000-00000000d202', 'DEMO-RD', 'DEMO R&D & Homologation', 'DEMO DATA — NOT ACTUAL COMPANY FINANCIALS')
ON CONFLICT (code) DO NOTHING;

INSERT INTO demo_workspace.demo_journals (id, journal_number, posting_date, period_code, source_type, reference, description, status) VALUES
('00000000-0000-4000-8000-00000000d301', 'DEMO-JV-0001', '2026-12-01', '2026-12', 'CAPITAL', 'DEMO-CAP-001', 'DEMO DATA — NOT ACTUAL COMPANY FINANCIALS — Initial Sandbox Equity', 'POSTED'),
('00000000-0000-4000-8000-00000000d302', 'DEMO-JV-0002', '2026-12-10', '2026-12', 'SALES_INVOICE', 'DEMO-INV-001', 'DEMO DATA — NOT ACTUAL COMPANY FINANCIALS — Sample EV Sale', 'POSTED')
ON CONFLICT (journal_number) DO NOTHING;

INSERT INTO demo_workspace.demo_journal_lines (id, journal_id, account_code, account_name, account_type, debit_paise, credit_paise, cost_centre_code, description) VALUES
('00000000-0000-4000-8000-00000000d311', '00000000-0000-4000-8000-00000000d301', '1010', 'DEMO Cash & Bank (Sandbox)', 'ASSET', 400000000, 0, 'DEMO-OPS', 'Demo seed capital inflow'),
('00000000-0000-4000-8000-00000000d312', '00000000-0000-4000-8000-00000000d301', '3010', 'DEMO Seed Capital', 'EQUITY', 0, 400000000, 'DEMO-OPS', 'Demo seed capital equity'),
('00000000-0000-4000-8000-00000000d313', '00000000-0000-4000-8000-00000000d302', '1010', 'DEMO Cash & Bank (Sandbox)', 'ASSET', 14999000, 0, 'DEMO-OPS', 'Demo vehicle receipt'),
('00000000-0000-4000-8000-00000000d314', '00000000-0000-4000-8000-00000000d302', '4010', 'DEMO Vehicle Sales Revenue', 'INCOME', 0, 14999000, 'DEMO-OPS', 'Demo vehicle revenue')
ON CONFLICT (id) DO NOTHING;

INSERT INTO demo_workspace.demo_warehouses (id, code, name, city, state, warehouse_type) VALUES
('00000000-0000-4000-8000-00000000d401', 'DEMO-WH-BBSR', 'DEMO Bhubaneswar Central Hub', 'Bhubaneswar', 'Odisha', 'CENTRAL'),
('00000000-0000-4000-8000-00000000d402', 'DEMO-WH-CTC', 'DEMO Cuttack Distribution Point', 'Cuttack', 'Odisha', 'REGIONAL')
ON CONFLICT (code) DO NOTHING;

INSERT INTO demo_workspace.demo_skus (id, sku_code, name, category, unit_cost_paise, selling_price_paise, tax_rate_bps, reorder_threshold, serial_tracked) VALUES
('00000000-0000-4000-8000-00000000d501', 'DEMO-HRN-PRIME', 'DEMO Heroine Prime (Odisha Edition)', 'VEHICLE', 10500000, 14999000, 500, 5, TRUE),
('00000000-0000-4000-8000-00000000d502', 'DEMO-BAT-4KWH', 'DEMO LFP 4.0 kWh Battery Pack', 'BATTERY', 3800000, 5200000, 1800, 8, TRUE)
ON CONFLICT (sku_code) DO NOTHING;

INSERT INTO demo_workspace.demo_stock_balances (id, warehouse_id, sku_id, on_hand_qty, reserved_qty, damaged_qty) VALUES
('00000000-0000-4000-8000-00000000d601', '00000000-0000-4000-8000-00000000d401', '00000000-0000-4000-8000-00000000d501', 14, 2, 0),
('00000000-0000-4000-8000-00000000d602', '00000000-0000-4000-8000-00000000d402', '00000000-0000-4000-8000-00000000d502', 5, 1, 0)
ON CONFLICT (warehouse_id, sku_id) DO NOTHING;

INSERT INTO demo_workspace.demo_suppliers (id, code, name, contact_name, email, phone, gstin, payment_terms_days) VALUES
('00000000-0000-4000-8000-00000000d701', 'DEMO-SUP-01', 'DEMO Kalinga Powertrain Components', 'Demo Contact', 'demo.supplier@heroineev.com', '+91-9000000001', '21AAACD0000A1Z5', 30)
ON CONFLICT (code) DO NOTHING;

INSERT INTO demo_workspace.demo_distributors (id, code, name, territory_state, territory_districts, contact_email, phone, credit_limit_paise) VALUES
('00000000-0000-4000-8000-00000000d801', 'DEMO-DIST-OD-01', 'DEMO Coastal Odisha Mobility Distributors', 'Odisha', 'Khordha, Cuttack, Puri', 'demo.distributor@heroineev.com', '+91-9000000002', 250000000)
ON CONFLICT (code) DO NOTHING;

INSERT INTO demo_workspace.demo_dealers (id, slug, name, city, address, phone, operating_hours, flagship, active) VALUES
('00000000-0000-4000-8000-00000000d901', 'demo-bhubaneswar-hub', 'DEMO Bhubaneswar Experience Studio', 'Bhubaneswar', 'DEMO Sandbox Address, Patia, Bhubaneswar, Odisha', '+91-9000000003', '09:30 - 19:30', TRUE, TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO demo_workspace.demo_crm_leads (id, dealer_id, source, topic, full_name, email, phone, city, message, status, interested_vehicle_slug, notes_count) VALUES
('00000000-0000-4000-8000-00000000da01', '00000000-0000-4000-8000-00000000d901', 'DEMO_WEB', 'DEMO Test Ride Inquiry', 'Demo Rider Khordha', 'demo.customer@heroineev.com', '+91-9000000004', 'Bhubaneswar', 'DEMO DATA — Sample Odisha EV inquiry', 'NEW', 'heroine-prime', 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO demo_workspace.demo_reservations (id, reservation_code, vehicle_slug, vehicle_name, colorway_slug, city, full_name, email, status, hold_expires_at) VALUES
('00000000-0000-4000-8000-00000000db01', 'DEMO-RES-001', 'heroine-prime', 'Heroine Prime', 'obsidian-onyx', 'Bhubaneswar', 'Demo Customer', 'demo.customer@heroineev.com', 'HELD', NOW() + INTERVAL '7 days')
ON CONFLICT (reservation_code) DO NOTHING;

INSERT INTO demo_workspace.demo_test_rides (id, pass_code, vehicle_slug, vehicle_name, city, slot_date, slot_time, full_name, email, status) VALUES
('00000000-0000-4000-8000-00000000dc01', 'DEMO-TR-001', 'heroine-prime', 'Heroine Prime', 'Bhubaneswar', CURRENT_DATE + 2, '11:00 AM', 'Demo Customer', 'demo.customer@heroineev.com', 'SCHEDULED')
ON CONFLICT (pass_code) DO NOTHING;
