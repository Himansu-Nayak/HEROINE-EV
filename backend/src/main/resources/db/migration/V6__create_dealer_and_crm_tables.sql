-- V6: Dealer Directory, CRM Leads / Inquiries & Notification Event Outbox

CREATE TABLE dealers (
    id              UUID PRIMARY KEY,
    slug            VARCHAR(80)  NOT NULL,
    name            VARCHAR(160) NOT NULL,
    city            VARCHAR(80)  NOT NULL,
    address         VARCHAR(255) NOT NULL,
    phone           VARCHAR(32),
    operating_hours VARCHAR(120) NOT NULL,
    is_flagship     BOOLEAN      NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_dealers_slug UNIQUE (slug)
);

CREATE INDEX idx_dealers_city ON dealers (city);

CREATE TABLE crm_leads (
    id          UUID PRIMARY KEY,
    user_id     UUID,
    source      VARCHAR(48)  NOT NULL,
    topic       VARCHAR(80)  NOT NULL,
    full_name   VARCHAR(120) NOT NULL,
    email       VARCHAR(255) NOT NULL,
    phone       VARCHAR(32),
    city        VARCHAR(80),
    message     VARCHAR(1000),
    status      VARCHAR(32)  NOT NULL DEFAULT 'NEW',
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_crm_leads_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_crm_leads_status CHECK (status IN ('NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'CLOSED'))
);

CREATE INDEX idx_crm_leads_status ON crm_leads (status);
CREATE INDEX idx_crm_leads_email ON crm_leads (email);

CREATE TABLE notification_events (
    id           UUID PRIMARY KEY,
    event_type   VARCHAR(64)  NOT NULL,
    channel      VARCHAR(32)  NOT NULL,
    recipient    VARCHAR(255) NOT NULL,
    entity_type  VARCHAR(64)  NOT NULL,
    entity_id    VARCHAR(96)  NOT NULL,
    payload_json VARCHAR(1500) NOT NULL,
    status       VARCHAR(32)  NOT NULL DEFAULT 'PENDING',
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    processed_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT chk_notification_status CHECK (status IN ('PENDING', 'SENT', 'FAILED'))
);

CREATE INDEX idx_notification_events_status ON notification_events (status);

INSERT INTO dealers (id, slug, name, city, address, phone, operating_hours, is_flagship, is_active, created_at, updated_at) VALUES
    ('66666666-6666-6666-6666-666666666601', 'indiranagar', 'HEROINE Space Indiranagar (Demo Location)', 'Bengaluru', '100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038', '+91 80 4110 0101', '10:00 AM - 8:30 PM Daily', TRUE, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('66666666-6666-6666-6666-666666666602', 'koramangala', 'HEROINE Studio Koramangala (Demo Location)', 'Bengaluru', '80 Feet Road, 4th Block, Koramangala, Bengaluru 560034', '+91 80 4110 0102', '10:00 AM - 8:00 PM Daily', FALSE, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('66666666-6666-6666-6666-666666666603', 'bandra-west', 'HEROINE Space Bandra West (Demo Location)', 'Mumbai', 'Linking Road, Bandra West, Mumbai 400050', '+91 22 4110 0201', '10:30 AM - 8:30 PM Daily', TRUE, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('66666666-6666-6666-6666-666666666604', 'connaught-place', 'HEROINE Studio Connaught Place (Demo Location)', 'Delhi', 'Outer Circle, Connaught Place, New Delhi 110001', '+91 11 4110 0301', '10:00 AM - 8:00 PM Daily', TRUE, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
