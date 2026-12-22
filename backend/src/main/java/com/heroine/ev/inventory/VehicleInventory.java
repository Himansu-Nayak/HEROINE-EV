package com.heroine.ev.inventory;

import com.heroine.ev.common.entity.BaseEntity;
import com.heroine.ev.dealer.Dealer;
import com.heroine.ev.vehicle.Vehicle;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

@Entity
@Table(name = "vehicle_inventory")
public class VehicleInventory extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dealer_id", nullable = false)
    private Dealer dealer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vehicle_id", nullable = false)
    private Vehicle vehicle;

    @Column(name = "colorway_slug", nullable = false, length = 64)
    private String colorwaySlug;

    @Column(name = "available_qty", nullable = false)
    private int availableQty = 0;

    @Column(name = "reserved_qty", nullable = false)
    private int reservedQty = 0;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "UNVERIFIED";

    @Version
    @Column(name = "version", nullable = false)
    private long version = 0L;

    public Dealer getDealer() { return dealer; }
    public void setDealer(Dealer dealer) { this.dealer = dealer; }
    public Vehicle getVehicle() { return vehicle; }
    public void setVehicle(Vehicle vehicle) { this.vehicle = vehicle; }
    public String getColorwaySlug() { return colorwaySlug; }
    public void setColorwaySlug(String colorwaySlug) { this.colorwaySlug = colorwaySlug; }
    public int getAvailableQty() { return availableQty; }
    public void setAvailableQty(int availableQty) { this.availableQty = availableQty; }
    public int getReservedQty() { return reservedQty; }
    public void setReservedQty(int reservedQty) { this.reservedQty = reservedQty; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public long getVersion() { return version; }
}
