-- V3: Vehicle Catalog Foundation Tables

CREATE TABLE vehicles (
    id             UUID PRIMARY KEY,
    slug           VARCHAR(64)  NOT NULL,
    name           VARCHAR(120) NOT NULL,
    category       VARCHAR(64)  NOT NULL,
    tagline        VARCHAR(255) NOT NULL,
    base_price_inr INTEGER      NOT NULL,
    range_km       INTEGER      NOT NULL,
    top_speed_kmh  INTEGER      NOT NULL,
    sprint_0_40    VARCHAR(16)  NOT NULL,
    is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_vehicles_slug UNIQUE (slug),
    CONSTRAINT chk_vehicles_price CHECK (base_price_inr > 0),
    CONSTRAINT chk_vehicles_range CHECK (range_km > 0)
);

CREATE TABLE vehicle_variants (
    id              UUID PRIMARY KEY,
    vehicle_id      UUID         NOT NULL,
    code            VARCHAR(64)  NOT NULL,
    name            VARCHAR(120) NOT NULL,
    colorway_name   VARCHAR(80)  NOT NULL,
    colorway_hex    VARCHAR(16)  NOT NULL,
    price_delta_inr INTEGER      NOT NULL DEFAULT 0,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_vehicle_variants_code UNIQUE (code),
    CONSTRAINT fk_vehicle_variants_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles (id) ON DELETE CASCADE
);

CREATE INDEX idx_vehicle_variants_vehicle ON vehicle_variants (vehicle_id);

CREATE TABLE vehicle_specifications (
    id          UUID PRIMARY KEY,
    vehicle_id  UUID         NOT NULL,
    spec_group  VARCHAR(64)  NOT NULL,
    spec_key    VARCHAR(96)  NOT NULL,
    spec_value  VARCHAR(255) NOT NULL,
    sort_order  INTEGER      NOT NULL DEFAULT 0,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_vehicle_specs_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles (id) ON DELETE CASCADE
);

CREATE INDEX idx_vehicle_specs_vehicle ON vehicle_specifications (vehicle_id);

INSERT INTO vehicles (id, slug, name, category, tagline, base_price_inr, range_km, top_speed_kmh, sprint_0_40, is_active, created_at, updated_at) VALUES
    ('22222222-2222-2222-2222-222222222201', 'pulse-s', 'Pulse S', 'Supersport', 'Precision in Motion. Dual swappable HyperDrive™ flagship.', 139900, 165, 105, '2.9s', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('22222222-2222-2222-2222-222222222202', 'apex-gt', 'Apex GT', 'Touring', 'Long-range grand tourer with tri-modular HyperDrive™ bays.', 159900, 210, 115, '3.1s', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('22222222-2222-2222-2222-222222222203', 'veloce-urban', 'Veloce Urban', 'Urban', 'Featherweight agile commuter with quick-release single cell.', 114900, 125, 90, '3.4s', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO vehicle_variants (id, vehicle_id, code, name, colorway_name, colorway_hex, price_delta_inr, is_active, created_at, updated_at) VALUES
    ('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201', 'PULSE-S-STEALTH', 'Pulse S // Hyper Dual-Pack', 'Stealth Obsidian', '#111111', 0, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222201', 'PULSE-S-PINK', 'Pulse S // Track Carbon Spec', 'Heroine Pink', '#F04491', 8000, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222202', 'APEX-GT-GREEN', 'Apex GT // Long-Range Touring', 'Kinetic Green', '#16A66A', 0, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('33333333-3333-3333-3333-333333333304', '22222222-2222-2222-2222-222222222203', 'VELOCE-WHITE', 'Veloce Urban // City Spec', 'Crisp White', '#FFFFFF', 0, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO vehicle_specifications (id, vehicle_id, spec_group, spec_key, spec_value, sort_order, created_at, updated_at) VALUES
    ('44444444-4444-4444-4444-444444444401', '22222222-2222-2222-2222-222222222201', 'Powertrain', 'Battery Architecture', 'Dual Swappable HyperDrive™ 3.94 kWh', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('44444444-4444-4444-4444-444444444402', '22222222-2222-2222-2222-222222222201', 'Powertrain', 'Ingress Protection', 'IP67 Aircraft-Grade Aluminum', 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('44444444-4444-4444-4444-444444444403', '22222222-2222-2222-2222-222222222202', 'Powertrain', 'Battery Architecture', 'Tri-Modular HyperDrive™ 5.91 kWh', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('44444444-4444-4444-4444-444444444404', '22222222-2222-2222-2222-222222222203', 'Powertrain', 'Battery Architecture', 'Single Quick-Release 1.97 kWh', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
