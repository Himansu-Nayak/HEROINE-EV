-- V8: Phase 18 CRM Operations, Lead Notes, Hold Expiry & Notification Outbox Tracking

ALTER TABLE crm_leads ADD COLUMN assigned_to_user_id UUID;
ALTER TABLE crm_leads ADD COLUMN dealer_id UUID;
ALTER TABLE crm_leads ADD COLUMN interested_vehicle_slug VARCHAR(80);
ALTER TABLE crm_leads ADD COLUMN notes_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE crm_leads ADD COLUMN last_activity_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE crm_leads ADD CONSTRAINT fk_crm_leads_assigned_user
    FOREIGN KEY (assigned_to_user_id) REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE crm_leads ADD CONSTRAINT fk_crm_leads_dealer
    FOREIGN KEY (dealer_id) REFERENCES dealers (id) ON DELETE SET NULL;

ALTER TABLE crm_leads DROP CONSTRAINT chk_crm_leads_status;
ALTER TABLE crm_leads ADD CONSTRAINT chk_crm_leads_status CHECK (
    status IN ('NEW', 'CONTACTED', 'QUALIFIED', 'FOLLOW_UP', 'CONVERTED', 'LOST', 'CLOSED')
);

CREATE INDEX idx_crm_leads_assigned ON crm_leads (assigned_to_user_id);

CREATE TABLE crm_lead_notes (
    id          UUID PRIMARY KEY,
    lead_id     UUID          NOT NULL,
    author_id   UUID,
    author_name VARCHAR(120)  NOT NULL,
    note_type   VARCHAR(32)   NOT NULL DEFAULT 'NOTE',
    content     VARCHAR(1500) NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_crm_lead_notes_lead FOREIGN KEY (lead_id) REFERENCES crm_leads (id) ON DELETE CASCADE,
    CONSTRAINT fk_crm_lead_notes_author FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_crm_lead_note_type CHECK (note_type IN ('NOTE', 'CALL', 'EMAIL', 'STATUS_CHANGE', 'ASSIGNMENT'))
);

CREATE INDEX idx_crm_lead_notes_lead ON crm_lead_notes (lead_id, created_at);

ALTER TABLE reservations ADD COLUMN hold_expires_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE reservations ADD COLUMN dealer_id UUID;
ALTER TABLE reservations ADD CONSTRAINT fk_reservations_dealer
    FOREIGN KEY (dealer_id) REFERENCES dealers (id) ON DELETE SET NULL;

ALTER TABLE reservations DROP CONSTRAINT chk_reservations_status;
ALTER TABLE reservations ADD CONSTRAINT chk_reservations_status CHECK (
    status IN ('HELD', 'CONFIRMED', 'CANCELLED', 'EXPIRED')
);

ALTER TABLE notification_events ADD COLUMN attempt_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE notification_events ADD COLUMN last_attempt_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE notification_events ADD COLUMN failure_reason VARCHAR(500);

ALTER TABLE notification_events DROP CONSTRAINT chk_notification_status;
ALTER TABLE notification_events ADD CONSTRAINT chk_notification_status CHECK (
    status IN ('PENDING', 'PROCESSING', 'SENT', 'DELIVERED', 'FAILED')
);

-- Grant DEALER_ADMIN operational read/update permissions (idempotent for H2 + PostgreSQL)
INSERT INTO role_permissions (role_id, permission_id)
SELECT '11111111-1111-1111-1111-111111111102', '55555555-5555-5555-5555-555555555508'
WHERE NOT EXISTS (
    SELECT 1 FROM role_permissions
    WHERE role_id = '11111111-1111-1111-1111-111111111102'
      AND permission_id = '55555555-5555-5555-5555-555555555508'
);

INSERT INTO role_permissions (role_id, permission_id)
SELECT '11111111-1111-1111-1111-111111111102', '55555555-5555-5555-5555-555555555509'
WHERE NOT EXISTS (
    SELECT 1 FROM role_permissions
    WHERE role_id = '11111111-1111-1111-1111-111111111102'
      AND permission_id = '55555555-5555-5555-5555-555555555509'
);
