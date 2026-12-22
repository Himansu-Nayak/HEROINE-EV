-- V9: Phase 19 Notification Delivery Infrastructure, Idempotency & Customer Communication Preferences

ALTER TABLE notification_events ADD COLUMN idempotency_key VARCHAR(128);
ALTER TABLE notification_events ADD COLUMN max_attempts INTEGER NOT NULL DEFAULT 5;
ALTER TABLE notification_events ADD COLUMN next_retry_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE notification_events ADD COLUMN claimed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE notification_events ADD COLUMN claimed_by VARCHAR(64);
ALTER TABLE notification_events ADD COLUMN provider_name VARCHAR(64);
ALTER TABLE notification_events ADD COLUMN provider_message_id VARCHAR(128);
ALTER TABLE notification_events ADD COLUMN delivered_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE notification_events ADD CONSTRAINT uq_notification_idempotency UNIQUE (idempotency_key);

ALTER TABLE notification_events DROP CONSTRAINT chk_notification_status;
ALTER TABLE notification_events ADD CONSTRAINT chk_notification_status CHECK (
    status IN ('PENDING', 'PROCESSING', 'SENT', 'DELIVERED', 'FAILED', 'DEAD_LETTER', 'NOT_CONFIGURED')
);

CREATE INDEX idx_notification_events_queue ON notification_events (status, next_retry_at);

CREATE TABLE customer_communication_preferences (
    user_id                 UUID PRIMARY KEY,
    email_updates           BOOLEAN NOT NULL DEFAULT TRUE,
    whatsapp_updates        BOOLEAN NOT NULL DEFAULT FALSE,
    sms_updates             BOOLEAN NOT NULL DEFAULT FALSE,
    essential_transactional BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_comm_prefs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
