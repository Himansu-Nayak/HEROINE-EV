package com.heroine.ev.vehicle;

import com.heroine.ev.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "vehicle_specifications")
public class VehicleSpecification extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vehicle_id", nullable = false)
    private Vehicle vehicle;

    @Column(name = "spec_group", nullable = false, length = 64)
    private String specGroup;

    @Column(name = "spec_key", nullable = false, length = 96)
    private String specKey;

    @Column(name = "spec_value", nullable = false, length = 255)
    private String specValue;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public String getSpecGroup() { return specGroup; }
    public String getSpecKey() { return specKey; }
    public String getSpecValue() { return specValue; }
    public int getSortOrder() { return sortOrder; }
}
