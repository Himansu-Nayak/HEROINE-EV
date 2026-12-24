-- V19: Phase 57.2 Enterprise Procurement, Partial GRN, Serialized Intake, QC & 3-Way Supplier Invoice Matching

-- 1. Seed GRNI (Goods Received Not Invoiced) control account in Chart of Accounts
INSERT INTO chart_of_accounts (id, code, name, account_type, sub_type, normal_balance, is_system, active, created_at)
SELECT '70000000-0000-0000-0000-000000002015', '2015', 'Goods Received Not Invoiced (GRNI)', 'LIABILITY', 'CURRENT_LIABILITY', 'CREDIT', TRUE, TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM chart_of_accounts WHERE code = '2015');

-- 2. Extend purchase_orders statuses & purchase_order_items quantity ledger
ALTER TABLE purchase_orders DROP CONSTRAINT chk_po_status;
ALTER TABLE purchase_orders ADD CONSTRAINT chk_po_status CHECK (status IN (
    'DRAFT', 'APPROVED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'INVOICED', 'PAID', 'CLOSED', 'CANCELLED'
));

ALTER TABLE purchase_order_items ADD COLUMN accepted_qty INT NOT NULL DEFAULT 0;
ALTER TABLE purchase_order_items ADD COLUMN qc_hold_qty INT NOT NULL DEFAULT 0;
ALTER TABLE purchase_order_items ADD COLUMN rejected_qty INT NOT NULL DEFAULT 0;
ALTER TABLE purchase_order_items ADD COLUMN invoiced_qty INT NOT NULL DEFAULT 0;
ALTER TABLE purchase_order_items ADD COLUMN replacement_due_qty INT NOT NULL DEFAULT 0;

ALTER TABLE purchase_order_items DROP CONSTRAINT chk_poi_qty;
ALTER TABLE purchase_order_items ADD CONSTRAINT chk_poi_qty CHECK (
    quantity > 0
    AND received_qty >= 0 AND received_qty <= quantity
    AND accepted_qty >= 0 AND qc_hold_qty >= 0 AND rejected_qty >= 0
    AND accepted_qty + qc_hold_qty + rejected_qty <= received_qty
    AND invoiced_qty >= 0 AND invoiced_qty <= accepted_qty
    AND replacement_due_qty >= 0
);

-- 3. Goods Receipt Notes (GRN) & GRN Lines
CREATE TABLE goods_receipt_notes (
    id               UUID PRIMARY KEY,
    grn_number       VARCHAR(48) NOT NULL,
    po_id            UUID        NOT NULL,
    supplier_id      UUID        NOT NULL,
    warehouse_id     UUID        NOT NULL,
    challan_number   VARCHAR(80) NOT NULL,
    shipment_ref     VARCHAR(80),
    idempotency_key  VARCHAR(120) NOT NULL,
    status           VARCHAR(32) NOT NULL DEFAULT 'RECEIVED',
    notes            VARCHAR(400),
    journal_entry_id UUID,
    received_by      UUID        NOT NULL,
    received_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_grn_number UNIQUE (grn_number),
    CONSTRAINT uq_grn_idempotency UNIQUE (idempotency_key),
    CONSTRAINT uq_grn_supplier_challan UNIQUE (supplier_id, challan_number),
    CONSTRAINT fk_grn_po FOREIGN KEY (po_id) REFERENCES purchase_orders (id),
    CONSTRAINT fk_grn_sup FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
    CONSTRAINT fk_grn_wh FOREIGN KEY (warehouse_id) REFERENCES warehouses (id),
    CONSTRAINT chk_grn_status CHECK (status IN (
        'DRAFT', 'RECEIVED', 'QC_IN_PROGRESS', 'PARTIALLY_ACCEPTED', 'ACCEPTED', 'PARTIALLY_REJECTED', 'REJECTED', 'CANCELLED'
    ))
);
CREATE INDEX idx_grn_po ON goods_receipt_notes (po_id);

CREATE TABLE grn_lines (
    id              UUID PRIMARY KEY,
    grn_id          UUID   NOT NULL,
    po_line_id      UUID   NOT NULL,
    sku_id          UUID   NOT NULL,
    received_qty    INT    NOT NULL,
    accepted_qty    INT    NOT NULL DEFAULT 0,
    qc_hold_qty     INT    NOT NULL DEFAULT 0,
    rejected_qty    INT    NOT NULL DEFAULT 0,
    unit_cost_paise BIGINT NOT NULL,
    tax_rate_bps    INT    NOT NULL DEFAULT 500,
    CONSTRAINT fk_grnl_grn FOREIGN KEY (grn_id) REFERENCES goods_receipt_notes (id) ON DELETE RESTRICT,
    CONSTRAINT fk_grnl_pol FOREIGN KEY (po_line_id) REFERENCES purchase_order_items (id),
    CONSTRAINT fk_grnl_sku FOREIGN KEY (sku_id) REFERENCES sku_catalog (id),
    CONSTRAINT chk_grnl_qty CHECK (
        received_qty > 0
        AND accepted_qty >= 0 AND qc_hold_qty >= 0 AND rejected_qty >= 0
        AND accepted_qty + qc_hold_qty + rejected_qty = received_qty
    )
);
CREATE INDEX idx_grnl_grn ON grn_lines (grn_id);

-- 4. Incoming Quality Control Inspections
CREATE TABLE grn_qc_inspections (
    id              UUID PRIMARY KEY,
    grn_id          UUID        NOT NULL,
    grn_line_id     UUID        NOT NULL,
    vehicle_unit_id UUID,
    sku_id          UUID        NOT NULL,
    decision        VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    defect_code     VARCHAR(64),
    remarks         VARCHAR(400),
    checklist_json  TEXT,
    inspected_by    UUID,
    inspected_at    TIMESTAMP WITH TIME ZONE,
    released_by     UUID,
    released_at     TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_gqc_grn FOREIGN KEY (grn_id) REFERENCES goods_receipt_notes (id) ON DELETE RESTRICT,
    CONSTRAINT fk_gqc_grnl FOREIGN KEY (grn_line_id) REFERENCES grn_lines (id) ON DELETE RESTRICT,
    CONSTRAINT fk_gqc_unit FOREIGN KEY (vehicle_unit_id) REFERENCES serialized_vehicles (id),
    CONSTRAINT chk_gqc_decision CHECK (decision IN ('PENDING', 'PASS', 'HOLD', 'FAIL'))
);
CREATE INDEX idx_gqc_grn ON grn_qc_inspections (grn_id, decision);

-- 5. Link Serialized Vehicles to PO / GRN / Supplier provenance
ALTER TABLE serialized_vehicles ADD COLUMN po_id UUID;
ALTER TABLE serialized_vehicles ADD COLUMN po_line_id UUID;
ALTER TABLE serialized_vehicles ADD COLUMN grn_id UUID;
ALTER TABLE serialized_vehicles ADD COLUMN grn_line_id UUID;
ALTER TABLE serialized_vehicles ADD COLUMN supplier_id UUID;
CREATE INDEX idx_sv_grn ON serialized_vehicles (grn_id);
CREATE INDEX idx_sv_po ON serialized_vehicles (po_id);

-- 6. Supplier Invoices & 3-Way Matching
CREATE TABLE supplier_invoices (
    id               UUID PRIMARY KEY,
    supplier_id      UUID         NOT NULL,
    po_id            UUID         NOT NULL,
    invoice_number   VARCHAR(80)  NOT NULL,
    invoice_date     DATE         NOT NULL,
    subtotal_paise   BIGINT       NOT NULL,
    tax_paise        BIGINT       NOT NULL DEFAULT 0,
    freight_paise    BIGINT       NOT NULL DEFAULT 0,
    discount_paise   BIGINT       NOT NULL DEFAULT 0,
    total_paise      BIGINT       NOT NULL,
    match_status     VARCHAR(32)  NOT NULL DEFAULT 'BLOCKED',
    variance_notes   VARCHAR(500),
    journal_entry_id UUID,
    idempotency_key  VARCHAR(120) NOT NULL,
    created_by       UUID         NOT NULL,
    approved_by      UUID,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_sinv_idempotency UNIQUE (idempotency_key),
    CONSTRAINT uq_sinv_sup_num UNIQUE (supplier_id, invoice_number),
    CONSTRAINT fk_sinv_sup FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
    CONSTRAINT fk_sinv_po FOREIGN KEY (po_id) REFERENCES purchase_orders (id),
    CONSTRAINT chk_sinv_amounts CHECK (subtotal_paise >= 0 AND tax_paise >= 0 AND freight_paise >= 0 AND discount_paise >= 0 AND total_paise >= 0),
    CONSTRAINT chk_sinv_status CHECK (match_status IN (
        'MATCHED', 'PARTIALLY_MATCHED', 'PRICE_VARIANCE', 'QUANTITY_VARIANCE',
        'TAX_VARIANCE', 'BLOCKED', 'UNDER_REVIEW', 'APPROVED', 'POSTED', 'PAID', 'CANCELLED'
    ))
);
CREATE INDEX idx_sinv_po ON supplier_invoices (po_id);

CREATE TABLE supplier_invoice_lines (
    id              UUID PRIMARY KEY,
    invoice_id      UUID   NOT NULL,
    po_line_id      UUID   NOT NULL,
    grn_line_id     UUID,
    sku_id          UUID   NOT NULL,
    invoiced_qty    INT    NOT NULL,
    unit_cost_paise BIGINT NOT NULL,
    tax_rate_bps    INT    NOT NULL DEFAULT 500,
    line_total_paise BIGINT NOT NULL,
    CONSTRAINT fk_sinvl_inv FOREIGN KEY (invoice_id) REFERENCES supplier_invoices (id) ON DELETE RESTRICT,
    CONSTRAINT fk_sinvl_pol FOREIGN KEY (po_line_id) REFERENCES purchase_order_items (id),
    CONSTRAINT fk_sinvl_grnl FOREIGN KEY (grn_line_id) REFERENCES grn_lines (id),
    CONSTRAINT chk_sinvl_qty CHECK (invoiced_qty > 0 AND unit_cost_paise >= 0 AND line_total_paise >= 0)
);
CREATE INDEX idx_sinvl_inv ON supplier_invoice_lines (invoice_id);
