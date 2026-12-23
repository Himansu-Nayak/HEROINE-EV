-- V17: Phase 57.1 Serialized Vehicle Registry, Component History, Movement History & Demo Workspace

-- 1. Extend aggregate warehouse stock balances & movements with qc_hold_qty and demo_qty (nonnegative)
ALTER TABLE warehouse_stock_balances ADD COLUMN qc_hold_qty INT NOT NULL DEFAULT 0;
ALTER TABLE warehouse_stock_balances ADD COLUMN demo_qty INT NOT NULL DEFAULT 0;
ALTER TABLE warehouse_stock_balances ADD CONSTRAINT chk_wsb_qc_non_neg CHECK (qc_hold_qty >= 0 AND demo_qty >= 0);
ALTER TABLE warehouse_stock_movements ADD COLUMN delta_qc_hold INT NOT NULL DEFAULT 0;
ALTER TABLE warehouse_stock_movements ADD COLUMN delta_demo_qty INT NOT NULL DEFAULT 0;

ALTER TABLE demo_workspace.demo_stock_balances ADD COLUMN qc_hold_qty INT NOT NULL DEFAULT 0;
ALTER TABLE demo_workspace.demo_stock_balances ADD COLUMN demo_qty INT NOT NULL DEFAULT 0;
ALTER TABLE demo_workspace.demo_stock_balances ADD CONSTRAINT chk_demo_wsb_qc_non_neg CHECK (qc_hold_qty >= 0 AND demo_qty >= 0);
ALTER TABLE demo_workspace.demo_stock_movements ADD COLUMN delta_qc_hold INT NOT NULL DEFAULT 0;
ALTER TABLE demo_workspace.demo_stock_movements ADD COLUMN delta_demo_qty INT NOT NULL DEFAULT 0;

-- 2. Production serialized vehicle registry (mandatory active VEHICLE serial_tracked SKU)
CREATE TABLE serialized_vehicles (
    id               UUID PRIMARY KEY,
    asset_code       VARCHAR(48)  NOT NULL,
    vin              VARCHAR(64)  NOT NULL,
    sku_id           UUID         NOT NULL,
    vehicle_model    VARCHAR(120) NOT NULL,
    variant_name     VARCHAR(120) NOT NULL,
    colorway         VARCHAR(80)  NOT NULL,
    motor_serial     VARCHAR(80)  NOT NULL,
    battery_serial   VARCHAR(80)  NOT NULL,
    charger_serial   VARCHAR(80),
    warehouse_id     UUID         NOT NULL,
    location_label   VARCHAR(160),
    custodian_type   VARCHAR(32)  NOT NULL DEFAULT 'WAREHOUSE',
    custodian_id     UUID         NOT NULL,
    custodian_name   VARCHAR(160) NOT NULL,
    ownership_type   VARCHAR(32)  NOT NULL DEFAULT 'COMPANY_OWNED',
    owner_party_name VARCHAR(160) NOT NULL DEFAULT 'HEROINE-EV',
    quality_status   VARCHAR(24)  NOT NULL DEFAULT 'PENDING',
    inventory_status VARCHAR(24)  NOT NULL DEFAULT 'QC_PENDING',
    acquisition_ref  VARCHAR(120),
    version          BIGINT       NOT NULL DEFAULT 0,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_sv_asset_code UNIQUE (asset_code),
    CONSTRAINT uq_sv_vin UNIQUE (vin),
    CONSTRAINT uq_sv_motor_serial UNIQUE (motor_serial),
    CONSTRAINT uq_sv_battery_serial UNIQUE (battery_serial),
    CONSTRAINT uq_sv_charger_serial UNIQUE (charger_serial),
    CONSTRAINT fk_sv_sku FOREIGN KEY (sku_id) REFERENCES sku_catalog (id),
    CONSTRAINT fk_sv_wh FOREIGN KEY (warehouse_id) REFERENCES warehouses (id),
    CONSTRAINT chk_sv_custodian_type CHECK (custodian_type = 'WAREHOUSE'),
    CONSTRAINT chk_sv_ownership_type CHECK (ownership_type IN ('COMPANY_OWNED', 'CONSIGNMENT')),
    CONSTRAINT chk_sv_quality_status CHECK (quality_status IN ('PENDING', 'PASSED', 'HOLD', 'FAILED')),
    CONSTRAINT chk_sv_inventory_status CHECK (inventory_status IN (
        'RECEIVED', 'QC_PENDING', 'QC_HOLD', 'AVAILABLE', 'RESERVED', 'ALLOCATED',
        'DEMO', 'SOLD', 'DELIVERED', 'RETURNED', 'DAMAGED', 'SERVICE_HOLD', 'RETIRED'
    ))
);

CREATE INDEX idx_sv_warehouse ON serialized_vehicles (warehouse_id);
CREATE INDEX idx_sv_sku ON serialized_vehicles (sku_id);
CREATE INDEX idx_sv_status ON serialized_vehicles (inventory_status, quality_status);
CREATE INDEX idx_sv_created ON serialized_vehicles (created_at DESC);

CREATE TABLE serialized_vehicle_components (
    id              UUID PRIMARY KEY,
    vehicle_unit_id UUID        NOT NULL,
    component_type  VARCHAR(24) NOT NULL,
    serial_number   VARCHAR(80) NOT NULL,
    active          BOOLEAN     NOT NULL DEFAULT TRUE,
    assigned_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    removed_at      TIMESTAMP WITH TIME ZONE,
    reason          VARCHAR(240),
    actor_user_id   UUID,
    CONSTRAINT fk_svc_unit FOREIGN KEY (vehicle_unit_id) REFERENCES serialized_vehicles (id) ON DELETE RESTRICT,
    CONSTRAINT chk_svc_type CHECK (component_type IN ('MOTOR', 'BATTERY', 'CHARGER'))
);

CREATE INDEX idx_svc_unit ON serialized_vehicle_components (vehicle_unit_id, component_type);
CREATE INDEX idx_svc_serial ON serialized_vehicle_components (serial_number);

CREATE TABLE serialized_vehicle_history (
    id                  UUID PRIMARY KEY,
    vehicle_unit_id     UUID         NOT NULL,
    event_type          VARCHAR(32)  NOT NULL,
    from_warehouse_id   UUID,
    to_warehouse_id     UUID,
    from_status         VARCHAR(24),
    to_status           VARCHAR(24),
    from_quality_status VARCHAR(24),
    to_quality_status   VARCHAR(24),
    from_custodian      VARCHAR(160),
    to_custodian        VARCHAR(160),
    reference_code      VARCHAR(120),
    notes               VARCHAR(400) NOT NULL,
    actor_user_id       UUID         NOT NULL,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_svh_unit FOREIGN KEY (vehicle_unit_id) REFERENCES serialized_vehicles (id) ON DELETE RESTRICT
);

CREATE INDEX idx_svh_unit_created ON serialized_vehicle_history (vehicle_unit_id, created_at DESC);

-- 3. Isolated demo_workspace serialized vehicle tables
CREATE TABLE demo_workspace.demo_serialized_vehicles (
    id               UUID PRIMARY KEY,
    asset_code       VARCHAR(48)  NOT NULL UNIQUE,
    vin              VARCHAR(64)  NOT NULL UNIQUE,
    sku_id           UUID         NOT NULL,
    vehicle_model    VARCHAR(120) NOT NULL,
    variant_name     VARCHAR(120) NOT NULL,
    colorway         VARCHAR(80)  NOT NULL,
    motor_serial     VARCHAR(80)  NOT NULL UNIQUE,
    battery_serial   VARCHAR(80)  NOT NULL UNIQUE,
    charger_serial   VARCHAR(80)  UNIQUE,
    warehouse_id     UUID         NOT NULL,
    location_label   VARCHAR(160),
    custodian_type   VARCHAR(32)  NOT NULL DEFAULT 'WAREHOUSE',
    custodian_id     UUID         NOT NULL,
    custodian_name   VARCHAR(160) NOT NULL,
    ownership_type   VARCHAR(32)  NOT NULL DEFAULT 'COMPANY_OWNED',
    owner_party_name VARCHAR(160) NOT NULL DEFAULT 'DEMO HEROINE-EV',
    quality_status   VARCHAR(24)  NOT NULL DEFAULT 'PENDING',
    inventory_status VARCHAR(24)  NOT NULL DEFAULT 'QC_PENDING',
    acquisition_ref  VARCHAR(120),
    version          BIGINT       NOT NULL DEFAULT 0,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE demo_workspace.demo_serialized_vehicle_components (
    id              UUID PRIMARY KEY,
    vehicle_unit_id UUID        NOT NULL REFERENCES demo_workspace.demo_serialized_vehicles (id) ON DELETE RESTRICT,
    component_type  VARCHAR(24) NOT NULL,
    serial_number   VARCHAR(80) NOT NULL,
    active          BOOLEAN     NOT NULL DEFAULT TRUE,
    assigned_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    removed_at      TIMESTAMP WITH TIME ZONE,
    reason          VARCHAR(240),
    actor_user_id   UUID
);

CREATE TABLE demo_workspace.demo_serialized_vehicle_history (
    id                  UUID PRIMARY KEY,
    vehicle_unit_id     UUID         NOT NULL REFERENCES demo_workspace.demo_serialized_vehicles (id) ON DELETE RESTRICT,
    event_type          VARCHAR(32)  NOT NULL,
    from_warehouse_id   UUID,
    to_warehouse_id     UUID,
    from_status         VARCHAR(24),
    to_status           VARCHAR(24),
    from_quality_status VARCHAR(24),
    to_quality_status   VARCHAR(24),
    from_custodian      VARCHAR(160),
    to_custodian        VARCHAR(160),
    reference_code      VARCHAR(120),
    notes               VARCHAR(400) NOT NULL,
    actor_user_id       UUID         NOT NULL,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Align demo_stock_balances for DEMO-HRN-PRIME to match the 2 seeded demo scooters (1 AVAILABLE, 1 QC_HOLD)
UPDATE demo_workspace.demo_stock_balances
SET on_hand_qty = 2, reserved_qty = 0, damaged_qty = 0, qc_hold_qty = 1, demo_qty = 0
WHERE warehouse_id = '00000000-0000-4000-8000-00000000d401'
  AND sku_id = '00000000-0000-4000-8000-00000000d501';

INSERT INTO demo_workspace.demo_stock_movements (
    id, warehouse_code, sku_code, movement_type, delta_on_hand, delta_reserved, delta_damaged, delta_qc_hold, delta_demo_qty, reason
) VALUES (
    '00000000-0000-4000-8000-00000000df01', 'DEMO-WH-BBSR', 'DEMO-HRN-PRIME', 'OPENING', 2, 0, 0, 1, 0,
    'DEMO DATA — Initial 2 seeded serialized scooters (1 AVAILABLE, 1 QC_HOLD)'
);

INSERT INTO demo_workspace.demo_serialized_vehicles (
    id, asset_code, vin, sku_id, vehicle_model, variant_name, colorway,
    motor_serial, battery_serial, charger_serial, warehouse_id, location_label,
    custodian_type, custodian_id, custodian_name, ownership_type, owner_party_name,
    quality_status, inventory_status, acquisition_ref, created_at, updated_at
) VALUES
(
    '00000000-0000-4000-8000-00000000de01', 'DEMO-AST-001', 'DEMO-VIN-OD-0001',
    '00000000-0000-4000-8000-00000000d501', 'DEMO Heroine Prime', 'Odisha Edition', 'Obsidian Onyx',
    'DEMO-MTR-0001', 'DEMO-BAT-0001', 'DEMO-CHG-0001',
    '00000000-0000-4000-8000-00000000d401', 'Bay A-01 (DEMO)',
    'WAREHOUSE', '00000000-0000-4000-8000-00000000d401', 'DEMO Bhubaneswar Central Hub',
    'COMPANY_OWNED', 'DEMO HEROINE-EV', 'PASSED', 'AVAILABLE', 'DEMO-PO-001',
    TIMESTAMP '2026-12-20 10:00:00+00', TIMESTAMP '2026-12-20 10:00:00+00'
),
(
    '00000000-0000-4000-8000-00000000de02', 'DEMO-AST-002', 'DEMO-VIN-OD-0002',
    '00000000-0000-4000-8000-00000000d501', 'DEMO Heroine Prime', 'Odisha Edition', 'Heroine Pink',
    'DEMO-MTR-0002', 'DEMO-BAT-0002', 'DEMO-CHG-0002',
    '00000000-0000-4000-8000-00000000d401', 'QC Bay Q-02 (DEMO)',
    'WAREHOUSE', '00000000-0000-4000-8000-00000000d401', 'DEMO Bhubaneswar Central Hub',
    'COMPANY_OWNED', 'DEMO HEROINE-EV', 'HOLD', 'QC_HOLD', 'DEMO-PO-001',
    TIMESTAMP '2026-12-20 10:05:00+00', TIMESTAMP '2026-12-20 10:05:00+00'
);

INSERT INTO demo_workspace.demo_serialized_vehicle_components (id, vehicle_unit_id, component_type, serial_number, active, reason) VALUES
('00000000-0000-4000-8000-00000000de11', '00000000-0000-4000-8000-00000000de01', 'MOTOR', 'DEMO-MTR-0001', TRUE, 'Demo factory fitment'),
('00000000-0000-4000-8000-00000000de12', '00000000-0000-4000-8000-00000000de01', 'BATTERY', 'DEMO-BAT-0001', TRUE, 'Demo factory fitment'),
('00000000-0000-4000-8000-00000000de13', '00000000-0000-4000-8000-00000000de02', 'MOTOR', 'DEMO-MTR-0002', TRUE, 'Demo factory fitment'),
('00000000-0000-4000-8000-00000000de14', '00000000-0000-4000-8000-00000000de02', 'BATTERY', 'DEMO-BAT-0002', TRUE, 'Demo factory fitment');

INSERT INTO demo_workspace.demo_serialized_vehicle_history (id, vehicle_unit_id, event_type, to_warehouse_id, to_status, to_quality_status, to_custodian, reference_code, notes, actor_user_id) VALUES
('00000000-0000-4000-8000-00000000de21', '00000000-0000-4000-8000-00000000de01', 'REGISTERED', '00000000-0000-4000-8000-00000000d401', 'AVAILABLE', 'PASSED', 'DEMO Bhubaneswar Central Hub', 'DEMO-PO-001', 'DEMO seeded unit', '00000000-0000-4000-8000-00000000d001'),
('00000000-0000-4000-8000-00000000de22', '00000000-0000-4000-8000-00000000de02', 'REGISTERED', '00000000-0000-4000-8000-00000000d401', 'QC_HOLD', 'HOLD', 'DEMO Bhubaneswar Central Hub', 'DEMO-PO-001', 'DEMO seeded unit on QC hold', '00000000-0000-4000-8000-00000000d001');
