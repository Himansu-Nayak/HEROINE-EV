-- V18: Phase 57.1.4 Separate authoritative current component state from append-only component events

ALTER TABLE serialized_vehicle_components ADD COLUMN event_type VARCHAR(24) NOT NULL DEFAULT 'INSTALLED';
ALTER TABLE demo_workspace.demo_serialized_vehicle_components ADD COLUMN event_type VARCHAR(24) NOT NULL DEFAULT 'INSTALLED';

CREATE TABLE serialized_vehicle_component_current (
    vehicle_unit_id UUID        NOT NULL REFERENCES serialized_vehicles (id) ON DELETE RESTRICT,
    component_type  VARCHAR(24) NOT NULL CHECK (component_type IN ('MOTOR', 'BATTERY', 'CHARGER')),
    serial_number   VARCHAR(80) NOT NULL,
    assigned_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    reason          VARCHAR(240),
    actor_user_id   UUID,
    PRIMARY KEY (vehicle_unit_id, component_type),
    CONSTRAINT uq_svcc_type_serial UNIQUE (component_type, serial_number)
);

CREATE TABLE demo_workspace.demo_serialized_vehicle_component_current (
    vehicle_unit_id UUID        NOT NULL REFERENCES demo_workspace.demo_serialized_vehicles (id) ON DELETE RESTRICT,
    component_type  VARCHAR(24) NOT NULL CHECK (component_type IN ('MOTOR', 'BATTERY', 'CHARGER')),
    serial_number   VARCHAR(80) NOT NULL,
    assigned_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    reason          VARCHAR(240),
    actor_user_id   UUID,
    PRIMARY KEY (vehicle_unit_id, component_type),
    CONSTRAINT uq_demo_svcc_type_serial UNIQUE (component_type, serial_number)
);

-- Backfill current fitted components for any existing seeded demo serialized vehicles
INSERT INTO demo_workspace.demo_serialized_vehicle_component_current (
    vehicle_unit_id, component_type, serial_number, assigned_at, reason
)
SELECT id, 'MOTOR', motor_serial, created_at, 'Demo factory fitment'
FROM demo_workspace.demo_serialized_vehicles;

INSERT INTO demo_workspace.demo_serialized_vehicle_component_current (
    vehicle_unit_id, component_type, serial_number, assigned_at, reason
)
SELECT id, 'BATTERY', battery_serial, created_at, 'Demo factory fitment'
FROM demo_workspace.demo_serialized_vehicles;

INSERT INTO demo_workspace.demo_serialized_vehicle_component_current (
    vehicle_unit_id, component_type, serial_number, assigned_at, reason
)
SELECT id, 'CHARGER', charger_serial, created_at, 'Demo factory fitment'
FROM demo_workspace.demo_serialized_vehicles
WHERE charger_serial IS NOT NULL;
