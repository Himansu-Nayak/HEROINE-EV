-- V14: Phase 54 ERP, Double-Entry Accounting, Inception Costing, Multi-Warehouse Inventory, Procurement & Distributor Portals

-- 1. Enterprise Roles & Granular Permissions
INSERT INTO roles (id, code, name, description, created_at, updated_at) VALUES
    ('11111111-1111-1111-1111-111111111104', 'OWNER', 'Owner / Super Admin', 'Full executive, financial, operational, and approval authority', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('11111111-1111-1111-1111-111111111105', 'FINANCE_ACCOUNTANT', 'Finance / Accountant', 'Double-entry ledger, invoicing, AR/AP, and financial statements', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('11111111-1111-1111-1111-111111111106', 'INVENTORY_MANAGER', 'Inventory / Warehouse Manager', 'Warehouse stock, SKU catalog, transfers, receipts, and reconciliation', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('11111111-1111-1111-1111-111111111107', 'DISTRIBUTOR', 'Distributor', 'Territory-scoped dealer network, stock, orders, and settlements', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('11111111-1111-1111-1111-111111111108', 'STAFF', 'Staff / Employee', 'Assigned operational tasks, leads, and customer support', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO permissions (id, code, description, created_at, updated_at) VALUES
    ('55555555-5555-5555-5555-555555555521', 'ACCOUNTING_READ', 'Read chart of accounts, journals, and financial statements', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('55555555-5555-5555-5555-555555555522', 'ACCOUNTING_JOURNAL_CREATE', 'Create draft journal entries and expense vouchers', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('55555555-5555-5555-5555-555555555523', 'ACCOUNTING_JOURNAL_POST', 'Post, reverse, and close financial periods', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('55555555-5555-5555-5555-555555555524', 'INCEPTION_COST_READ', 'Read startup and project inception expenditure records', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('55555555-5555-5555-5555-555555555525', 'INCEPTION_COST_WRITE', 'Create and verify startup expenditure and budget records', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('55555555-5555-5555-5555-555555555526', 'INVENTORY_READ', 'Read warehouses, SKUs, and stock movement ledger', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('55555555-5555-5555-5555-555555555527', 'INVENTORY_WRITE', 'Execute stock inward, outward, transfers, and adjustments', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('55555555-5555-5555-5555-555555555528', 'PURCHASE_CREATE', 'Create suppliers and purchase orders', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('55555555-5555-5555-5555-555555555529', 'PURCHASE_APPROVE', 'Approve purchase orders and supplier invoices', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('55555555-5555-5555-5555-555555555530', 'DISTRIBUTOR_READ', 'Read assigned distributor territory and orders', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('55555555-5555-5555-5555-555555555531', 'DISTRIBUTOR_MANAGE', 'Manage distributors and territories', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- OWNER gets all ERP + existing admin permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT '11111111-1111-1111-1111-111111111104', id FROM permissions;

-- ADMIN gets operational + inventory + procurement + distributor + read-only accounting/inception
INSERT INTO role_permissions (role_id, permission_id)
SELECT '11111111-1111-1111-1111-111111111103', id FROM permissions
WHERE code IN ('INVENTORY_READ','INVENTORY_WRITE','PURCHASE_CREATE','PURCHASE_APPROVE','DISTRIBUTOR_READ','DISTRIBUTOR_MANAGE','ACCOUNTING_READ','INCEPTION_COST_READ');

-- FINANCE_ACCOUNTANT gets accounting + inception + purchase approval
INSERT INTO role_permissions (role_id, permission_id)
SELECT '11111111-1111-1111-1111-111111111105', id FROM permissions
WHERE code IN ('ACCOUNTING_READ','ACCOUNTING_JOURNAL_CREATE','ACCOUNTING_JOURNAL_POST','INCEPTION_COST_READ','INCEPTION_COST_WRITE','PURCHASE_APPROVE');

-- INVENTORY_MANAGER gets inventory + purchase create
INSERT INTO role_permissions (role_id, permission_id)
SELECT '11111111-1111-1111-1111-111111111106', id FROM permissions
WHERE code IN ('INVENTORY_READ','INVENTORY_WRITE','PURCHASE_CREATE');

-- DISTRIBUTOR gets distributor + inventory read
INSERT INTO role_permissions (role_id, permission_id)
SELECT '11111111-1111-1111-1111-111111111107', id FROM permissions
WHERE code IN ('DISTRIBUTOR_READ','INVENTORY_READ');

-- 2. Double-Entry Accounting (All amounts in integer paise)
CREATE TABLE chart_of_accounts (
    id             UUID PRIMARY KEY,
    code           VARCHAR(24)  NOT NULL,
    name           VARCHAR(160) NOT NULL,
    account_type   VARCHAR(24)  NOT NULL,
    sub_type       VARCHAR(64)  NOT NULL,
    normal_balance VARCHAR(10)  NOT NULL,
    is_system      BOOLEAN      NOT NULL DEFAULT FALSE,
    active         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_coa_code UNIQUE (code),
    CONSTRAINT chk_coa_type CHECK (account_type IN ('ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE')),
    CONSTRAINT chk_coa_normal CHECK (normal_balance IN ('DEBIT', 'CREDIT'))
);

INSERT INTO chart_of_accounts (id, code, name, account_type, sub_type, normal_balance, is_system, active, created_at) VALUES
    ('70000000-0000-0000-0000-000000001010', '1010', 'Cash on Hand', 'ASSET', 'CURRENT_ASSET', 'DEBIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000001020', '1020', 'Operating Bank Account', 'ASSET', 'CURRENT_ASSET', 'DEBIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000001100', '1100', 'Accounts Receivable', 'ASSET', 'CURRENT_ASSET', 'DEBIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000001200', '1200', 'Inventory Asset', 'ASSET', 'CURRENT_ASSET', 'DEBIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000001500', '1500', 'Fixed Assets & Equipment', 'ASSET', 'FIXED_ASSET', 'DEBIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000002010', '2010', 'Accounts Payable', 'LIABILITY', 'CURRENT_LIABILITY', 'CREDIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000002100', '2100', 'Customer Advances & Deposits', 'LIABILITY', 'CURRENT_LIABILITY', 'CREDIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000002200', '2200', 'GST Tax Control Payable', 'LIABILITY', 'TAX_LIABILITY', 'CREDIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000002300', '2300', 'Loans & Borrowings', 'LIABILITY', 'LONG_TERM_LIABILITY', 'CREDIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000003010', '3010', 'Owner Capital', 'EQUITY', 'CAPITAL', 'CREDIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000003020', '3020', 'Retained Earnings', 'EQUITY', 'RETAINED_EARNINGS', 'CREDIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000004010', '4010', 'Vehicle Sales Revenue', 'INCOME', 'OPERATING_REVENUE', 'CREDIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000004020', '4020', 'Spare Parts & Accessories Revenue', 'INCOME', 'OPERATING_REVENUE', 'CREDIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000004030', '4030', 'Service & Support Income', 'INCOME', 'OPERATING_REVENUE', 'CREDIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000005010', '5010', 'Inventory Cost of Goods Sold', 'EXPENSE', 'COGS', 'DEBIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000005100', '5100', 'Hosting, Domain & Cloud Infrastructure', 'EXPENSE', 'OPERATING_EXPENSE', 'DEBIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000005110', '5110', 'Software, API & AI Subscriptions', 'EXPENSE', 'OPERATING_EXPENSE', 'DEBIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000005120', '5120', 'Marketing & Brand Promotion', 'EXPENSE', 'OPERATING_EXPENSE', 'DEBIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000005130', '5130', 'Legal, MCA & Professional Fees', 'EXPENSE', 'OPERATING_EXPENSE', 'DEBIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000005140', '5140', 'Salaries & Contractor Payments', 'EXPENSE', 'OPERATING_EXPENSE', 'DEBIT', TRUE, TRUE, CURRENT_TIMESTAMP),
    ('70000000-0000-0000-0000-000000005150', '5150', 'General Operating Expenses', 'EXPENSE', 'OPERATING_EXPENSE', 'DEBIT', TRUE, TRUE, CURRENT_TIMESTAMP);

CREATE TABLE financial_periods (
    id          UUID PRIMARY KEY,
    period_code VARCHAR(16) NOT NULL,
    start_date  DATE        NOT NULL,
    end_date    DATE        NOT NULL,
    status      VARCHAR(16) NOT NULL DEFAULT 'OPEN',
    closed_by   UUID,
    closed_at   TIMESTAMP WITH TIME ZONE,
    CONSTRAINT uq_fin_period_code UNIQUE (period_code),
    CONSTRAINT chk_fin_period_status CHECK (status IN ('OPEN', 'CLOSED'))
);

INSERT INTO financial_periods (id, period_code, start_date, end_date, status) VALUES
    ('71000000-0000-0000-0000-000000002026', 'FY2026-27', DATE '2026-04-01', DATE '2027-03-31', 'OPEN');

CREATE TABLE journal_entries (
    id                  UUID PRIMARY KEY,
    journal_number      VARCHAR(40)  NOT NULL,
    posting_date        DATE         NOT NULL,
    period_id           UUID         NOT NULL,
    source_type         VARCHAR(40)  NOT NULL,
    source_id           VARCHAR(64),
    reference           VARCHAR(120),
    description         VARCHAR(400) NOT NULL,
    status              VARCHAR(16)  NOT NULL DEFAULT 'DRAFT',
    reversed_journal_id UUID,
    created_by          UUID         NOT NULL,
    approved_by         UUID,
    posted_at           TIMESTAMP WITH TIME ZONE,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_journal_number UNIQUE (journal_number),
    CONSTRAINT fk_je_period FOREIGN KEY (period_id) REFERENCES financial_periods (id),
    CONSTRAINT chk_je_status CHECK (status IN ('DRAFT', 'APPROVED', 'POSTED', 'REVERSED', 'VOID'))
);

CREATE TABLE journal_lines (
    id               UUID PRIMARY KEY,
    journal_entry_id UUID         NOT NULL,
    account_id       UUID         NOT NULL,
    debit_paise      BIGINT       NOT NULL DEFAULT 0,
    credit_paise     BIGINT       NOT NULL DEFAULT 0,
    cost_centre_code VARCHAR(40),
    description      VARCHAR(300),
    CONSTRAINT fk_jl_entry FOREIGN KEY (journal_entry_id) REFERENCES journal_entries (id) ON DELETE CASCADE,
    CONSTRAINT fk_jl_account FOREIGN KEY (account_id) REFERENCES chart_of_accounts (id),
    CONSTRAINT chk_jl_amounts CHECK (debit_paise >= 0 AND credit_paise >= 0 AND (debit_paise > 0 OR credit_paise > 0))
);

CREATE INDEX idx_je_posting_date ON journal_entries (posting_date);
CREATE INDEX idx_jl_account ON journal_lines (account_id);

-- 3. Startup & Project Inception Costing + Budgets
CREATE TABLE project_cost_centres (
    id          UUID PRIMARY KEY,
    code        VARCHAR(40)  NOT NULL,
    name        VARCHAR(120) NOT NULL,
    description VARCHAR(300),
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_cost_centre_code UNIQUE (code)
);

INSERT INTO project_cost_centres (id, code, name, description, active) VALUES
    ('72000000-0000-0000-0000-000000000001', 'PLATFORM_DEV', 'HEROINE-EV Platform Development', 'Software engineering, architecture, and product build', TRUE),
    ('72000000-0000-0000-0000-000000000002', 'WEB_INFRA', 'Website & Cloud Infrastructure', 'Domains, Hostinger VPS, SSL, CI/CD, and monitoring', TRUE),
    ('72000000-0000-0000-0000-000000000003', 'VEHICLE_ENG', 'Vehicle Engineering & Prototypes', 'R&D, prototypes, testing, and homologation', TRUE),
    ('72000000-0000-0000-0000-000000000004', 'MARKETING', 'Brand & Marketing Operations', 'Design, brand launch, and Odisha campaigns', TRUE),
    ('72000000-0000-0000-0000-000000000005', 'SALES_OPS', 'Sales, Dealer & Network Expansion', 'Dealer onboarding and Odisha corridor rollout', TRUE);

CREATE TABLE inception_expenditures (
    id                  UUID PRIMARY KEY,
    entry_number        VARCHAR(40)  NOT NULL,
    expense_date        DATE         NOT NULL,
    vendor_name         VARCHAR(160) NOT NULL,
    description         VARCHAR(400) NOT NULL,
    category            VARCHAR(64)  NOT NULL,
    cost_centre_id      UUID         NOT NULL,
    amount_paise        BIGINT       NOT NULL,
    currency            VARCHAR(8)   NOT NULL DEFAULT 'INR',
    payment_source      VARCHAR(80)  NOT NULL,
    invoice_ref         VARCHAR(120) NOT NULL,
    verification_status VARCHAR(32)  NOT NULL DEFAULT 'AWAITING_RECONCILIATION',
    journal_entry_id    UUID,
    created_by          UUID         NOT NULL,
    approved_by         UUID,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_inception_entry_no UNIQUE (entry_number),
    CONSTRAINT uq_inception_dedup UNIQUE (expense_date, vendor_name, amount_paise, invoice_ref),
    CONSTRAINT fk_inc_cost_centre FOREIGN KEY (cost_centre_id) REFERENCES project_cost_centres (id),
    CONSTRAINT chk_inc_amount CHECK (amount_paise > 0),
    CONSTRAINT chk_inc_verif CHECK (verification_status IN (
        'VERIFIED_EVIDENCE', 'OWNER_CONFIRMED', 'AWAITING_RECONCILIATION', 'DISPUTED'
    ))
);

CREATE TABLE startup_capital_entries (
    id               UUID PRIMARY KEY,
    entry_number     VARCHAR(40)  NOT NULL,
    entry_date       DATE         NOT NULL,
    capital_type     VARCHAR(32)  NOT NULL,
    source_name      VARCHAR(160) NOT NULL,
    amount_paise     BIGINT       NOT NULL,
    notes            VARCHAR(400),
    journal_entry_id UUID,
    created_by       UUID         NOT NULL,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_capital_entry_no UNIQUE (entry_number),
    CONSTRAINT chk_cap_amount CHECK (amount_paise > 0),
    CONSTRAINT chk_cap_type CHECK (capital_type IN ('OWNER_CAPITAL', 'SHARE_CAPITAL', 'LOAN', 'ADVANCE', 'GRANT'))
);

CREATE TABLE business_budgets (
    id                   UUID PRIMARY KEY,
    budget_name          VARCHAR(160) NOT NULL,
    period_code          VARCHAR(16)  NOT NULL,
    cost_centre_id       UUID         NOT NULL,
    account_id           UUID         NOT NULL,
    scenario             VARCHAR(24)  NOT NULL DEFAULT 'BASE',
    budget_paise         BIGINT       NOT NULL,
    is_forecast_estimate BOOLEAN      NOT NULL DEFAULT TRUE,
    notes                VARCHAR(300),
    created_by           UUID         NOT NULL,
    created_at           TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_bud_cc FOREIGN KEY (cost_centre_id) REFERENCES project_cost_centres (id),
    CONSTRAINT fk_bud_acc FOREIGN KEY (account_id) REFERENCES chart_of_accounts (id),
    CONSTRAINT chk_bud_scenario CHECK (scenario IN ('BASE', 'OPTIMISTIC', 'CONSERVATIVE')),
    CONSTRAINT chk_bud_amount CHECK (budget_paise >= 0)
);

-- 4. Multi-Warehouse Inventory, Procurement, Suppliers & Distributors
CREATE TABLE warehouses (
    id             UUID PRIMARY KEY,
    code           VARCHAR(32)  NOT NULL,
    name           VARCHAR(160) NOT NULL,
    city           VARCHAR(80)  NOT NULL,
    state          VARCHAR(80)  NOT NULL,
    warehouse_type VARCHAR(24)  NOT NULL,
    active         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_warehouse_code UNIQUE (code),
    CONSTRAINT chk_warehouse_type CHECK (warehouse_type IN ('CENTRAL', 'REGIONAL', 'DEALER', 'DISTRIBUTOR'))
);

INSERT INTO warehouses (id, code, name, city, state, warehouse_type, active, created_at) VALUES
    ('73000000-0000-0000-0000-000000000001', 'WH-OD-CENTRAL', 'HEROINE-EV Odisha Central Hub', 'Bhubaneswar', 'Odisha', 'CENTRAL', TRUE, CURRENT_TIMESTAMP);

CREATE TABLE sku_catalog (
    id                UUID PRIMARY KEY,
    sku_code          VARCHAR(64)  NOT NULL,
    name              VARCHAR(160) NOT NULL,
    category          VARCHAR(32)  NOT NULL,
    vehicle_id        UUID,
    unit_cost_paise   BIGINT       NOT NULL DEFAULT 0,
    selling_price_paise BIGINT     NOT NULL DEFAULT 0,
    tax_rate_bps      INT          NOT NULL DEFAULT 500,
    reorder_threshold INT          NOT NULL DEFAULT 5,
    serial_tracked    BOOLEAN      NOT NULL DEFAULT FALSE,
    active            BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_sku_code UNIQUE (sku_code),
    CONSTRAINT chk_sku_cat CHECK (category IN ('VEHICLE', 'BATTERY', 'CHARGER', 'MOTOR', 'CONTROLLER', 'SPARE_PART', 'ACCESSORY'))
);

CREATE TABLE warehouse_stock_balances (
    id           UUID PRIMARY KEY,
    warehouse_id UUID   NOT NULL,
    sku_id       UUID   NOT NULL,
    on_hand_qty  INT    NOT NULL DEFAULT 0,
    reserved_qty INT    NOT NULL DEFAULT 0,
    damaged_qty  INT    NOT NULL DEFAULT 0,
    version      BIGINT NOT NULL DEFAULT 0,
    updated_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_wh_sku UNIQUE (warehouse_id, sku_id),
    CONSTRAINT fk_wsb_wh FOREIGN KEY (warehouse_id) REFERENCES warehouses (id),
    CONSTRAINT fk_wsb_sku FOREIGN KEY (sku_id) REFERENCES sku_catalog (id),
    CONSTRAINT chk_wsb_non_neg CHECK (on_hand_qty >= 0 AND reserved_qty >= 0 AND damaged_qty >= 0)
);

CREATE TABLE warehouse_stock_movements (
    id              UUID PRIMARY KEY,
    movement_number VARCHAR(40)  NOT NULL,
    warehouse_id    UUID         NOT NULL,
    sku_id          UUID         NOT NULL,
    movement_type   VARCHAR(32)  NOT NULL,
    delta_on_hand   INT          NOT NULL,
    delta_reserved  INT          NOT NULL DEFAULT 0,
    delta_damaged   INT          NOT NULL DEFAULT 0,
    unit_cost_paise BIGINT       NOT NULL DEFAULT 0,
    reference_type  VARCHAR(40),
    reference_id    VARCHAR(64),
    reason          VARCHAR(300) NOT NULL,
    approval_status VARCHAR(24)  NOT NULL DEFAULT 'APPROVED',
    actor_user_id   UUID         NOT NULL,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_wh_move_no UNIQUE (movement_number),
    CONSTRAINT fk_wsm_wh FOREIGN KEY (warehouse_id) REFERENCES warehouses (id),
    CONSTRAINT fk_wsm_sku FOREIGN KEY (sku_id) REFERENCES sku_catalog (id),
    CONSTRAINT chk_wsm_type CHECK (movement_type IN (
        'OPENING', 'PURCHASE_RECEIPT', 'TRANSFER_IN', 'TRANSFER_OUT',
        'SALE_ALLOCATION', 'RESERVATION', 'DAMAGED', 'RETURN', 'ADJUSTMENT'
    ))
);

CREATE TABLE suppliers (
    id                 UUID PRIMARY KEY,
    code               VARCHAR(32)  NOT NULL,
    name               VARCHAR(160) NOT NULL,
    contact_name       VARCHAR(120),
    email              VARCHAR(160),
    phone              VARCHAR(32),
    gstin              VARCHAR(24),
    payment_terms_days INT          NOT NULL DEFAULT 30,
    status             VARCHAR(16)  NOT NULL DEFAULT 'ACTIVE',
    created_at         TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_supplier_code UNIQUE (code),
    CONSTRAINT chk_supplier_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE TABLE purchase_orders (
    id               UUID PRIMARY KEY,
    po_number        VARCHAR(40) NOT NULL,
    supplier_id      UUID        NOT NULL,
    warehouse_id     UUID        NOT NULL,
    status           VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
    total_paise      BIGINT      NOT NULL DEFAULT 0,
    tax_paise        BIGINT      NOT NULL DEFAULT 0,
    journal_entry_id UUID,
    created_by       UUID        NOT NULL,
    approved_by      UUID,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_po_number UNIQUE (po_number),
    CONSTRAINT fk_po_sup FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
    CONSTRAINT fk_po_wh FOREIGN KEY (warehouse_id) REFERENCES warehouses (id),
    CONSTRAINT chk_po_status CHECK (status IN ('DRAFT', 'APPROVED', 'RECEIVED', 'INVOICED', 'PAID', 'CANCELLED'))
);

CREATE TABLE purchase_order_items (
    id              UUID PRIMARY KEY,
    po_id           UUID   NOT NULL,
    sku_id          UUID   NOT NULL,
    quantity        INT    NOT NULL,
    received_qty    INT    NOT NULL DEFAULT 0,
    unit_cost_paise BIGINT NOT NULL,
    tax_rate_bps    INT    NOT NULL DEFAULT 500,
    CONSTRAINT fk_poi_po FOREIGN KEY (po_id) REFERENCES purchase_orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_poi_sku FOREIGN KEY (sku_id) REFERENCES sku_catalog (id),
    CONSTRAINT chk_poi_qty CHECK (quantity > 0 AND received_qty >= 0)
);

CREATE TABLE distributors (
    id                  UUID PRIMARY KEY,
    code                VARCHAR(32)  NOT NULL,
    name                VARCHAR(160) NOT NULL,
    territory_state     VARCHAR(64)  NOT NULL DEFAULT 'Odisha',
    territory_districts VARCHAR(400) NOT NULL,
    contact_email       VARCHAR(160),
    phone               VARCHAR(32),
    credit_limit_paise  BIGINT       NOT NULL DEFAULT 0,
    active              BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_distributor_code UNIQUE (code)
);

CREATE TABLE distributor_users (
    id             UUID PRIMARY KEY,
    distributor_id UUID NOT NULL,
    user_id        UUID NOT NULL,
    role           VARCHAR(40) NOT NULL DEFAULT 'DISTRIBUTOR_ADMIN',
    active         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_dist_user UNIQUE (distributor_id, user_id),
    CONSTRAINT fk_du_dist FOREIGN KEY (distributor_id) REFERENCES distributors (id) ON DELETE CASCADE,
    CONSTRAINT fk_du_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE erp_invoices (
    id               UUID PRIMARY KEY,
    invoice_number   VARCHAR(40)  NOT NULL,
    invoice_type     VARCHAR(16)  NOT NULL,
    party_type       VARCHAR(24)  NOT NULL,
    party_id         UUID,
    party_name       VARCHAR(160) NOT NULL,
    subtotal_paise   BIGINT       NOT NULL,
    tax_paise        BIGINT       NOT NULL DEFAULT 0,
    total_paise      BIGINT       NOT NULL,
    paid_paise       BIGINT       NOT NULL DEFAULT 0,
    status           VARCHAR(16)  NOT NULL DEFAULT 'POSTED',
    due_date         DATE         NOT NULL,
    journal_entry_id UUID,
    created_by       UUID         NOT NULL,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_erp_inv_no UNIQUE (invoice_number),
    CONSTRAINT chk_erp_inv_type CHECK (invoice_type IN ('SALES', 'PURCHASE')),
    CONSTRAINT chk_erp_inv_status CHECK (status IN ('DRAFT', 'POSTED', 'PART_PAID', 'PAID', 'VOID')),
    CONSTRAINT chk_erp_inv_amounts CHECK (subtotal_paise >= 0 AND tax_paise >= 0 AND total_paise >= 0 AND paid_paise >= 0 AND paid_paise <= total_paise)
);
