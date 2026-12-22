package com.heroine.ev.customer;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "customer_communication_preferences")
public class CustomerCommunicationPreference {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "email_updates", nullable = false)
    private boolean emailUpdates = true;

    @Column(name = "whatsapp_updates", nullable = false)
    private boolean whatsappUpdates = false;

    @Column(name = "sms_updates", nullable = false)
    private boolean smsUpdates = false;

    @Column(name = "essential_transactional", nullable = false)
    private boolean essentialTransactional = true;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    protected void onSave() {
        updatedAt = Instant.now();
    }

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public boolean isEmailUpdates() { return emailUpdates; }
    public void setEmailUpdates(boolean emailUpdates) { this.emailUpdates = emailUpdates; }
    public boolean isWhatsappUpdates() { return whatsappUpdates; }
    public void setWhatsappUpdates(boolean whatsappUpdates) { this.whatsappUpdates = whatsappUpdates; }
    public boolean isSmsUpdates() { return smsUpdates; }
    public void setSmsUpdates(boolean smsUpdates) { this.smsUpdates = smsUpdates; }
    public boolean isEssentialTransactional() { return essentialTransactional; }
    public void setEssentialTransactional(boolean essentialTransactional) { this.essentialTransactional = essentialTransactional; }
    public Instant getUpdatedAt() { return updatedAt; }
}
