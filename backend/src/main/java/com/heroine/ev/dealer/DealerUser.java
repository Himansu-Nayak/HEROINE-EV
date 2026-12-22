package com.heroine.ev.dealer;

import com.heroine.ev.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.util.UUID;

@Entity
@Table(name = "dealer_users")
public class DealerUser extends BaseEntity {

    @Column(name = "dealer_id", nullable = false)
    private UUID dealerId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "dealer_role", nullable = false, length = 40)
    private String dealerRole;

    @Column(name = "active", nullable = false)
    private boolean active = true;

    public UUID getDealerId() { return dealerId; }
    public void setDealerId(UUID dealerId) { this.dealerId = dealerId; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getDealerRole() { return dealerRole; }
    public void setDealerRole(String dealerRole) { this.dealerRole = dealerRole; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
