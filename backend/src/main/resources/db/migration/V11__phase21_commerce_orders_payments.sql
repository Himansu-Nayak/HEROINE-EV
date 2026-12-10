-- V11: Phase 21 Commerce Core — Orders, Price Snapshots, Payments, Webhooks, Refunds & Reconciliation

CREATE TABLE vehicle_orders (
    id                  UUID PRIMARY KEY,
    order_ref           VARCHAR(36)  NOT NULL,
    reservation_id      UUID,
    user_id             UUID,
    dealer_id           UUID,
    config_ref          VARCHAR(32)  NOT NULL,
    status              VARCHAR(32)  NOT NULL DEFAULT 'HOLD_PENDING',
    currency            VARCHAR(8)   NOT NULL DEFAULT 'INR',
    pricing_complete    BOOLEAN      NOT NULL DEFAULT FALSE,
    quotation_required  BOOLEAN      NOT NULL DEFAULT TRUE,
    subtotal_inr        BIGINT       NOT NULL,
    tax_inr             BIGINT       NOT NULL DEFAULT 0,
    total_payable_inr   BIGINT,
    version             BIGINT       NOT NULL DEFAULT 0,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_vehicle_orders_ref UNIQUE (order_ref),
    CONSTRAINT fk_vehicle_orders_reservation FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE SET NULL,
    CONSTRAINT fk_vehicle_orders_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_vehicle_orders_dealer FOREIGN KEY (dealer_id) REFERENCES dealers (id) ON DELETE SET NULL,
    CONSTRAINT chk_vehicle_orders_status CHECK (status IN (
        'HOLD_PENDING', 'PAYMENT_INITIATED', 'CONFIRMED', 'CANCELLED',
        'EXPIRED', 'REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'
    ))
);

CREATE INDEX idx_vehicle_orders_user ON vehicle_orders (user_id);
CREATE INDEX idx_vehicle_orders_dealer ON vehicle_orders (dealer_id);
CREATE INDEX idx_vehicle_orders_status ON vehicle_orders (status);

CREATE TABLE order_items (
    id              UUID PRIMARY KEY,
    order_id        UUID         NOT NULL,
    item_type       VARCHAR(24)  NOT NULL,
    item_code       VARCHAR(80)  NOT NULL,
    title           VARCHAR(200) NOT NULL,
    quantity        INT          NOT NULL DEFAULT 1,
    unit_price_inr  BIGINT,
    price_verified  BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES vehicle_orders (id) ON DELETE CASCADE,
    CONSTRAINT chk_order_items_type CHECK (item_type IN ('VEHICLE', 'ACCESSORY'))
);

CREATE INDEX idx_order_items_order ON order_items (order_id);

CREATE TABLE order_price_snapshots (
    id                  UUID PRIMARY KEY,
    order_id            UUID         NOT NULL,
    config_ref          VARCHAR(32)  NOT NULL,
    quotation_required  BOOLEAN      NOT NULL DEFAULT TRUE,
    snapshot_json       TEXT         NOT NULL,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_order_snapshots_order FOREIGN KEY (order_id) REFERENCES vehicle_orders (id) ON DELETE CASCADE
);

CREATE TABLE payments (
    id                      UUID PRIMARY KEY,
    payment_ref             VARCHAR(40)  NOT NULL,
    order_id                UUID         NOT NULL,
    provider                VARCHAR(32)  NOT NULL,
    provider_order_id       VARCHAR(128),
    provider_payment_id     VARCHAR(128),
    amount_inr              BIGINT       NOT NULL,
    currency                VARCHAR(8)   NOT NULL DEFAULT 'INR',
    status                  VARCHAR(32)  NOT NULL DEFAULT 'INITIATED',
    version                 BIGINT       NOT NULL DEFAULT 0,
    created_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_payments_ref UNIQUE (payment_ref),
    CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES vehicle_orders (id) ON DELETE CASCADE,
    CONSTRAINT chk_payments_status CHECK (status IN (
        'INITIATED', 'PENDING', 'SUCCESS', 'FAILED', 'EXPIRED',
        'CANCELLED', 'REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'
    ))
);

CREATE INDEX idx_payments_order ON payments (order_id);
CREATE INDEX idx_payments_provider_order ON payments (provider, provider_order_id);

CREATE TABLE payment_attempts (
    id                  UUID PRIMARY KEY,
    payment_id          UUID         NOT NULL,
    attempt_number      INT          NOT NULL,
    idempotency_key     VARCHAR(128) NOT NULL,
    gateway_session_id  VARCHAR(128),
    status              VARCHAR(32)  NOT NULL,
    failure_reason      VARCHAR(300),
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_payment_attempts_idem UNIQUE (idempotency_key),
    CONSTRAINT fk_payment_attempts_payment FOREIGN KEY (payment_id) REFERENCES payments (id) ON DELETE CASCADE
);

CREATE TABLE payment_webhook_events (
    id                  UUID PRIMARY KEY,
    provider            VARCHAR(32)  NOT NULL,
    event_id            VARCHAR(128) NOT NULL,
    event_type          VARCHAR(80)  NOT NULL,
    signature_verified  BOOLEAN      NOT NULL DEFAULT FALSE,
    raw_payload_hash    VARCHAR(128) NOT NULL,
    processing_status   VARCHAR(32)  NOT NULL DEFAULT 'RECEIVED',
    received_at         TIMESTAMP WITH TIME ZONE NOT NULL,
    processed_at        TIMESTAMP WITH TIME ZONE,
    CONSTRAINT uq_payment_webhook_provider_event UNIQUE (provider, event_id)
);

CREATE TABLE refunds (
    id                      UUID PRIMARY KEY,
    refund_ref              VARCHAR(40)  NOT NULL,
    payment_id              UUID         NOT NULL,
    amount_inr              BIGINT       NOT NULL,
    reason                  VARCHAR(300) NOT NULL,
    status                  VARCHAR(32)  NOT NULL DEFAULT 'REFUND_PENDING',
    requested_by_user_id    UUID,
    created_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_refunds_ref UNIQUE (refund_ref),
    CONSTRAINT fk_refunds_payment FOREIGN KEY (payment_id) REFERENCES payments (id) ON DELETE CASCADE,
    CONSTRAINT fk_refunds_user FOREIGN KEY (requested_by_user_id) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE refund_transactions (
    id                  UUID PRIMARY KEY,
    refund_id           UUID         NOT NULL,
    provider_refund_id  VARCHAR(128),
    status              VARCHAR(32)  NOT NULL,
    recorded_at         TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_refund_tx_refund FOREIGN KEY (refund_id) REFERENCES refunds (id) ON DELETE CASCADE
);

CREATE TABLE order_status_history (
    id              UUID PRIMARY KEY,
    order_id        UUID         NOT NULL,
    from_status     VARCHAR(32),
    to_status       VARCHAR(32)  NOT NULL,
    actor_user_id   UUID,
    reason          VARCHAR(300),
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_order_history_order FOREIGN KEY (order_id) REFERENCES vehicle_orders (id) ON DELETE CASCADE
);

CREATE TABLE payment_reconciliation_records (
    id                  UUID PRIMARY KEY,
    order_id            UUID         NOT NULL,
    payment_id          UUID,
    discrepancy_type    VARCHAR(40)  NOT NULL,
    resolution_status   VARCHAR(32)  NOT NULL DEFAULT 'OPEN',
    summary             VARCHAR(500) NOT NULL,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_recon_order FOREIGN KEY (order_id) REFERENCES vehicle_orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_recon_payment FOREIGN KEY (payment_id) REFERENCES payments (id) ON DELETE SET NULL
);
