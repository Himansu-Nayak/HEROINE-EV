package com.heroine.ev.inventory;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "inventory_movements")
public class InventoryMovement {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "inventory_id", nullable = false)
    private VehicleInventory inventory;

    @Column(name = "delta_available", nullable = false)
    private int deltaAvailable;

    @Column(name = "delta_reserved", nullable = false)
    private int deltaReserved = 0;

    @Column(name = "reason", nullable = false, length = 300)
    private String reason;

    @Column(name = "actor_user_id")
    private UUID actorUserId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        if (id == null) id = UUID.randomUUID();
        if (createdAt == null) createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public VehicleInventory getInventory() { return inventory; }
    public void setInventory(VehicleInventory inventory) { this.inventory = inventory; }
    public int getDeltaAvailable() { return deltaAvailable; }
    public void setDeltaAvailable(int deltaAvailable) { this.deltaAvailable = deltaAvailable; }
    public int getDeltaReserved() { return deltaReserved; }
    public void setDeltaReserved(int deltaReserved) { this.deltaReserved = deltaReserved; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public UUID getActorUserId() { return actorUserId; }
    public void setActorUserId(UUID actorUserId) { this.actorUserId = actorUserId; }
    public Instant getCreatedAt() { return createdAt; }
}
