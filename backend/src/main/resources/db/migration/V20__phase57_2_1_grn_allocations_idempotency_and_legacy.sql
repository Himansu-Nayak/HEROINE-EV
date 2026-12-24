-- V20: Phase 57.2.1 Receipt-Specific 3-Way GRN Allocations, Request Fingerprints, Non-Serialized Partial QC & Legacy Receipt Preservation

-- 1. Extend grn_lines for receipt-level invoiced tracking and explicit QC hold quantity
ALTER TABLE grn_lines ADD COLUMN invoiced_qty INT NOT NULL DEFAULT 0;
ALTER TABLE grn_lines ADD COLUMN explicit_hold_qty INT NOT NULL DEFAULT 0;
ALTER TABLE grn_lines DROP CONSTRAINT chk_grnl_qty;
ALTER TABLE grn_lines ADD CONSTRAINT chk_grnl_qty CHECK (
    received_qty > 0
    AND accepted_qty >= 0 AND qc_hold_qty >= 0 AND explicit_hold_qty >= 0
    AND explicit_hold_qty <= qc_hold_qty
    AND rejected_qty >= 0
    AND accepted_qty + qc_hold_qty + rejected_qty = received_qty
    AND invoiced_qty >= 0 AND invoiced_qty <= accepted_qty
);

-- 2. Dedicated one-to-many supplier_invoice_grn_allocations table
CREATE TABLE supplier_invoice_grn_allocations (
    id                       UUID PRIMARY KEY,
    supplier_invoice_line_id UUID NOT NULL,
    grn_line_id              UUID NOT NULL,
    allocated_qty            INT  NOT NULL,
    created_at               TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_siga_invl FOREIGN KEY (supplier_invoice_line_id) REFERENCES supplier_invoice_lines (id) ON DELETE RESTRICT,
    CONSTRAINT fk_siga_grnl FOREIGN KEY (grn_line_id) REFERENCES grn_lines (id) ON DELETE RESTRICT,
    CONSTRAINT uq_siga_line_grnl UNIQUE (supplier_invoice_line_id, grn_line_id),
    CONSTRAINT chk_siga_qty CHECK (allocated_qty > 0)
);
CREATE INDEX idx_siga_grnl ON supplier_invoice_grn_allocations (grn_line_id);

-- 3. Canonical request fingerprints for conflict-safe idempotency
ALTER TABLE goods_receipt_notes ADD COLUMN request_fingerprint VARCHAR(64);
ALTER TABLE supplier_invoices ADD COLUMN request_fingerprint VARCHAR(64);

-- 4. Legacy pre-57.2 purchase order receipt preservation (never fabricate QC PASS on historical receipts)
ALTER TABLE purchase_order_items ADD COLUMN legacy_received_qty INT NOT NULL DEFAULT 0;
ALTER TABLE purchase_order_items DROP CONSTRAINT chk_poi_qty;
ALTER TABLE purchase_order_items ADD CONSTRAINT chk_poi_qty CHECK (
    quantity > 0
    AND received_qty >= 0 AND received_qty <= quantity
    AND accepted_qty >= 0 AND qc_hold_qty >= 0 AND rejected_qty >= 0 AND legacy_received_qty >= 0
    AND accepted_qty + qc_hold_qty + rejected_qty + legacy_received_qty <= received_qty
    AND invoiced_qty >= 0 AND invoiced_qty <= accepted_qty + legacy_received_qty
    AND replacement_due_qty >= 0
);

UPDATE purchase_order_items
SET legacy_received_qty = received_qty
WHERE received_qty > 0
  AND accepted_qty = 0
  AND qc_hold_qty = 0
  AND rejected_qty = 0
  AND legacy_received_qty = 0;
