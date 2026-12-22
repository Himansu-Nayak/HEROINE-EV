-- V10: Durable PostgreSQL persistence for Resend email idempotency, webhooks, OTP challenges, and distributed rate limiting

CREATE TABLE email_otp_challenges (
    id           UUID PRIMARY KEY,
    email_hash   VARCHAR(64) NOT NULL UNIQUE,
    otp_hash     VARCHAR(128) NOT NULL,
    salt_hex     VARCHAR(64) NOT NULL,
    attempts     INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 5,
    last_sent_at TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    consumed_at  TIMESTAMP WITH TIME ZONE,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_email_otp_expires ON email_otp_challenges (expires_at);

CREATE TABLE rate_limit_buckets (
    bucket_key    VARCHAR(160) PRIMARY KEY,
    window_start  TIMESTAMP WITH TIME ZONE NOT NULL,
    request_count INTEGER NOT NULL DEFAULT 0,
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE email_idempotency_records (
    id                  VARCHAR(64) PRIMARY KEY,
    request_id          VARCHAR(64) NOT NULL,
    template_id         VARCHAR(80) NOT NULL,
    recipient_masked    VARCHAR(160) NOT NULL,
    status              VARCHAR(24) NOT NULL,
    provider_message_id VARCHAR(128),
    idempotency_key     VARCHAR(128),
    error_code          VARCHAR(64),
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_email_idempotency_key UNIQUE (idempotency_key),
    CONSTRAINT chk_email_idem_status CHECK (
        status IN ('QUEUED', 'SENT', 'DELIVERED', 'BOUNCED', 'COMPLAINED', 'FAILED')
    )
);

CREATE INDEX idx_email_idem_provider_msg ON email_idempotency_records (provider_message_id);
CREATE INDEX idx_email_idem_status_created ON email_idempotency_records (status, created_at);

CREATE TABLE resend_webhook_events (
    svix_id             VARCHAR(128) PRIMARY KEY,
    event_type          VARCHAR(64) NOT NULL,
    provider_message_id VARCHAR(128),
    processed_at        TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_resend_wh_provider_msg ON resend_webhook_events (provider_message_id);
