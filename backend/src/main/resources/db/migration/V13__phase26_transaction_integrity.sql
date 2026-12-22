-- V13: Phase 26 Database-Backed Transaction Integrity, OTP Grant Replay Protection,
-- Durable Idempotency, Workflow Audit History, and Transactional Notification Outbox

CREATE TABLE otp_verification_grants (
    jti                   UUID PRIMARY KEY,
    challenge_id          UUID,
    email_hash            VARCHAR(64)  NOT NULL,
    purpose               VARCHAR(48)  NOT NULL,
    issued_at             TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at            TIMESTAMP WITH TIME ZONE NOT NULL,
    consumed_at           TIMESTAMP WITH TIME ZONE,
    consumed_by_operation VARCHAR(128)
);

CREATE INDEX idx_otp_grants_email_purpose ON otp_verification_grants (email_hash, purpose);
CREATE INDEX idx_otp_grants_expires ON otp_verification_grants (expires_at);

CREATE TABLE api_idempotency_records (
    id                  UUID PRIMARY KEY,
    caller_scope        VARCHAR(128) NOT NULL,
    operation_type      VARCHAR(48)  NOT NULL,
    idempotency_key     VARCHAR(128) NOT NULL,
    request_fingerprint VARCHAR(64)  NOT NULL,
    status              VARCHAR(24)  NOT NULL,
    response_status     INTEGER,
    response_body_json  TEXT,
    reference_id        VARCHAR(64),
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_api_idempotency_scope_op_key UNIQUE (caller_scope, operation_type, idempotency_key),
    CONSTRAINT chk_api_idempotency_status CHECK (status IN ('PROCESSING', 'COMPLETED', 'FAILED_RETRYABLE'))
);

CREATE INDEX idx_api_idem_expires ON api_idempotency_records (expires_at);

CREATE TABLE api_reservation_holds (
    id                      UUID PRIMARY KEY,
    reservation_code        VARCHAR(32)  NOT NULL,
    email_hash              VARCHAR(64)  NOT NULL,
    email_masked            VARCHAR(160) NOT NULL,
    vehicle_slug            VARCHAR(64)  NOT NULL,
    variant_id              VARCHAR(64)  NOT NULL,
    colorway_slug           VARCHAR(64)  NOT NULL,
    config_ref              VARCHAR(48)  NOT NULL,
    city                    VARCHAR(80)  NOT NULL,
    status                  VARCHAR(32)  NOT NULL DEFAULT 'HELD',
    verified_base_price_inr BIGINT,
    quotation_required      BOOLEAN      NOT NULL DEFAULT TRUE,
    expires_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    version                 BIGINT       NOT NULL DEFAULT 0,
    active_lock_key         VARCHAR(200),
    created_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_api_reservation_code UNIQUE (reservation_code),
    CONSTRAINT uq_api_res_active_lock UNIQUE (active_lock_key),
    CONSTRAINT chk_api_reservation_status CHECK (status IN (
        'CONFIGURATION_CREATED', 'RESERVATION_REQUESTED', 'HELD', 'CONFIRMED',
        'PAYMENT_PENDING', 'PAYMENT_CAPTURED', 'CANCELLED', 'EXPIRED'
    ))
);

CREATE INDEX idx_api_res_email_cfg ON api_reservation_holds (email_hash, vehicle_slug, colorway_slug, status);
CREATE INDEX idx_api_res_expires ON api_reservation_holds (expires_at);

CREATE TABLE api_test_ride_bookings (
    id           UUID PRIMARY KEY,
    pass_code    VARCHAR(32)  NOT NULL,
    email_hash   VARCHAR(64)  NOT NULL,
    email_masked VARCHAR(160) NOT NULL,
    vehicle_slug VARCHAR(64)  NOT NULL,
    city         VARCHAR(80)  NOT NULL,
    slot_date    VARCHAR(32)  NOT NULL,
    slot_time    VARCHAR(32)  NOT NULL,
    status       VARCHAR(32)  NOT NULL DEFAULT 'SCHEDULED',
    version         BIGINT       NOT NULL DEFAULT 0,
    active_lock_key VARCHAR(200),
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_api_test_ride_pass UNIQUE (pass_code),
    CONSTRAINT uq_api_ride_active_lock UNIQUE (active_lock_key),
    CONSTRAINT chk_api_test_ride_status CHECK (status IN ('SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'))
);

CREATE INDEX idx_api_ride_slot ON api_test_ride_bookings (email_hash, vehicle_slug, slot_date, slot_time, status);

CREATE TABLE api_service_tickets (
    id                       UUID PRIMARY KEY,
    ticket_code              VARCHAR(32)  NOT NULL,
    email_hash               VARCHAR(64),
    district_id              VARCHAR(64)  NOT NULL,
    district_name            VARCHAR(80)  NOT NULL,
    pin_code                 VARCHAR(12)  NOT NULL,
    routing_queue            VARCHAR(80)  NOT NULL,
    physical_coverage_status VARCHAR(48)  NOT NULL,
    eta_available            BOOLEAN      NOT NULL DEFAULT FALSE,
    workflow_status          VARCHAR(32)  NOT NULL DEFAULT 'NEW',
    priority                 VARCHAR(24)  NOT NULL DEFAULT 'NORMAL',
    assigned_to              VARCHAR(128),
    version                  BIGINT       NOT NULL DEFAULT 0,
    created_at               TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at               TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_api_service_ticket_code UNIQUE (ticket_code),
    CONSTRAINT chk_api_service_workflow_status CHECK (workflow_status IN (
        'NEW', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'WAITING_FOR_PARTS', 'RESOLVED', 'CLOSED'
    ))
);

CREATE INDEX idx_api_service_district ON api_service_tickets (district_id, workflow_status);

CREATE TABLE workflow_audit_history (
    id             UUID PRIMARY KEY,
    entity_type    VARCHAR(32)  NOT NULL,
    entity_code    VARCHAR(64)  NOT NULL,
    from_status    VARCHAR(32),
    to_status      VARCHAR(32)  NOT NULL,
    actor_scope    VARCHAR(128) NOT NULL,
    reason         VARCHAR(300),
    correlation_id VARCHAR(64),
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_workflow_audit_entity ON workflow_audit_history (entity_type, entity_code, created_at);

CREATE TABLE notification_outbox (
    id                  UUID PRIMARY KEY,
    event_type          VARCHAR(64)  NOT NULL,
    template_id         VARCHAR(80)  NOT NULL,
    recipient_masked    VARCHAR(160) NOT NULL,
    recipient_target    VARCHAR(255) NOT NULL,
    payload_json        TEXT         NOT NULL,
    idempotency_key     VARCHAR(128) NOT NULL,
    status              VARCHAR(24)  NOT NULL DEFAULT 'PENDING',
    attempts            INTEGER      NOT NULL DEFAULT 0,
    max_attempts        INTEGER      NOT NULL DEFAULT 5,
    next_retry_at       TIMESTAMP WITH TIME ZONE,
    claimed_by          VARCHAR(64),
    claimed_at          TIMESTAMP WITH TIME ZONE,
    provider_message_id VARCHAR(128),
    last_error_code     VARCHAR(64),
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_notification_outbox_idem UNIQUE (idempotency_key),
    CONSTRAINT chk_notification_outbox_status CHECK (status IN (
        'PENDING', 'PROCESSING', 'RETRY_PENDING', 'DELIVERED', 'FAILED_FINAL'
    ))
);

CREATE INDEX idx_notification_outbox_poll ON notification_outbox (status, next_retry_at);
