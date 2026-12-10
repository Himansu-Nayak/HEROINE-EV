-- V12: Phase 23 Enterprise Operations — Dealer Users, Inventory Visibility & Unified Service Queue

CREATE TABLE dealer_users (
    id          UUID PRIMARY KEY,
    dealer_id   UUID        NOT NULL,
    user_id     UUID        NOT NULL,
    dealer_role VARCHAR(40) NOT NULL,
    active      BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_dealer_users_pair UNIQUE (dealer_id, user_id),
    CONSTRAINT fk_dealer_users_dealer FOREIGN KEY (dealer_id) REFERENCES dealers (id) ON DELETE CASCADE,
    CONSTRAINT fk_dealer_users_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_dealer_users_role CHECK (dealer_role IN (
        'DEALER_OWNER', 'DEALER_ADMIN', 'DEALER_MANAGER', 'DEALER_SALES_EXECUTIVE', 'SERVICE_ADVISOR'
    ))
);

CREATE INDEX idx_dealer_users_user ON dealer_users (user_id);

CREATE TABLE vehicle_inventory (
    id              UUID PRIMARY KEY,
    dealer_id       UUID        NOT NULL,
    vehicle_id      UUID        NOT NULL,
    variant_id      UUID,
    colorway_slug   VARCHAR(64) NOT NULL,
    available_qty   INT         NOT NULL DEFAULT 0,
    reserved_qty    INT         NOT NULL DEFAULT 0,
    status          VARCHAR(32) NOT NULL DEFAULT 'UNVERIFIED',
    version         BIGINT      NOT NULL DEFAULT 0,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_inventory_slot UNIQUE (dealer_id, vehicle_id, colorway_slug),
    CONSTRAINT fk_inventory_dealer FOREIGN KEY (dealer_id) REFERENCES dealers (id) ON DELETE CASCADE,
    CONSTRAINT fk_inventory_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles (id),
    CONSTRAINT fk_inventory_variant FOREIGN KEY (variant_id) REFERENCES vehicle_variants (id),
    CONSTRAINT chk_inventory_non_negative CHECK (available_qty >= 0 AND reserved_qty >= 0)
);

CREATE TABLE inventory_movements (
    id              UUID PRIMARY KEY,
    inventory_id    UUID         NOT NULL,
    delta_available INT          NOT NULL,
    delta_reserved  INT          NOT NULL DEFAULT 0,
    reason          VARCHAR(300) NOT NULL,
    actor_user_id   UUID,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_inv_move_inv FOREIGN KEY (inventory_id) REFERENCES vehicle_inventory (id) ON DELETE CASCADE,
    CONSTRAINT fk_inv_move_actor FOREIGN KEY (actor_user_id) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE service_requests (
    id                  UUID PRIMARY KEY,
    request_code        VARCHAR(32)  NOT NULL,
    request_type        VARCHAR(24)  NOT NULL,
    user_id             UUID,
    dealer_id           UUID,
    assigned_to_user_id UUID,
    priority            VARCHAR(16)  NOT NULL DEFAULT 'NORMAL',
    status              VARCHAR(32)  NOT NULL DEFAULT 'OPEN',
    summary             VARCHAR(400) NOT NULL,
    internal_notes      TEXT,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_service_requests_code UNIQUE (request_code),
    CONSTRAINT fk_service_req_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_service_req_dealer FOREIGN KEY (dealer_id) REFERENCES dealers (id) ON DELETE SET NULL,
    CONSTRAINT fk_service_req_assignee FOREIGN KEY (assigned_to_user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_service_req_type CHECK (request_type IN ('SERVICE', 'WARRANTY', 'ROADSIDE', 'SUPPORT')),
    CONSTRAINT chk_service_req_priority CHECK (priority IN ('LOW', 'NORMAL', 'HIGH', 'EMERGENCY')),
    CONSTRAINT chk_service_req_status CHECK (status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED'))
);

CREATE INDEX idx_service_req_dealer ON service_requests (dealer_id);
CREATE INDEX idx_service_req_status ON service_requests (status);
