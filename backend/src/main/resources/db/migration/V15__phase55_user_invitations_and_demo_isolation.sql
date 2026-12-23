-- V15: Phase 55 User Invitations, Role Management & Demo Tenant Isolation

ALTER TABLE users ADD COLUMN is_demo BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE users DROP CONSTRAINT chk_users_status;
ALTER TABLE users ADD CONSTRAINT chk_users_status CHECK (
    status IN ('INVITED', 'PENDING_VERIFICATION', 'ACTIVE', 'PENDING', 'SUSPENDED', 'LOCKED', 'DISABLED', 'DELETED')
);

CREATE TABLE user_invitations (
    id          UUID PRIMARY KEY,
    user_id     UUID         NOT NULL,
    token_hash  VARCHAR(128) NOT NULL,
    invited_by  UUID,
    expires_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    accepted_at TIMESTAMP WITH TIME ZONE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_user_invitations_hash UNIQUE (token_hash),
    CONSTRAINT fk_ui_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_user_invitations_user ON user_invitations (user_id);
CREATE INDEX idx_users_is_demo ON users (is_demo);
