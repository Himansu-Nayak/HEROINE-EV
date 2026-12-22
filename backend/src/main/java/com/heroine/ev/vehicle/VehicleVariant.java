package com.heroine.ev.vehicle;

import com.heroine.ev.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "vehicle_variants")
public class VehicleVariant extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vehicle_id", nullable = false)
    private Vehicle vehicle;

    @Column(name = "code", nullable = false, unique = true, length = 64)
    private String code;

    @Column(name = "name", nullable = false, length = 120)
    private String name;

    @Column(name = "colorway_name", nullable = false, length = 80)
    private String colorwayName;

    @Column(name = "colorway_hex", nullable = false, length = 16)
    private String colorwayHex;

    @Column(name = "price_delta_inr", nullable = false)
    private int priceDeltaInr;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    public String getCode() { return code; }
    public String getName() { return name; }
    public String getColorwayName() { return colorwayName; }
    public String getColorwayHex() { return colorwayHex; }
    public int getPriceDeltaInr() { return priceDeltaInr; }
    public boolean isActive() { return active; }
}
