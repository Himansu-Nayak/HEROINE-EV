package com.heroine.ev.vehicle;

import com.heroine.ev.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "vehicles")
public class Vehicle extends BaseEntity {

    @Column(name = "slug", nullable = false, unique = true, length = 64)
    private String slug;

    @Column(name = "name", nullable = false, length = 120)
    private String name;

    @Column(name = "category", nullable = false, length = 64)
    private String category;

    @Column(name = "tagline", nullable = false, length = 255)
    private String tagline;

    @Column(name = "base_price_inr", nullable = false)
    private int basePriceInr;

    @Column(name = "range_km", nullable = false)
    private int rangeKm;

    @Column(name = "top_speed_kmh", nullable = false)
    private int topSpeedKmh;

    @Column(name = "sprint_0_40", nullable = false, length = 16)
    private String sprint040;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @OneToMany(mappedBy = "vehicle", fetch = FetchType.LAZY)
    @OrderBy("priceDeltaInr ASC")
    private List<VehicleVariant> variants = new ArrayList<>();

    @OneToMany(mappedBy = "vehicle", fetch = FetchType.LAZY)
    @OrderBy("sortOrder ASC")
    private List<VehicleSpecification> specifications = new ArrayList<>();

    public String getSlug() { return slug; }
    public String getName() { return name; }
    public String getCategory() { return category; }
    public String getTagline() { return tagline; }
    public int getBasePriceInr() { return basePriceInr; }
    public int getRangeKm() { return rangeKm; }
    public int getTopSpeedKmh() { return topSpeedKmh; }
    public String getSprint040() { return sprint040; }
    public boolean isActive() { return active; }
    public List<VehicleVariant> getVariants() { return variants; }
    public List<VehicleSpecification> getSpecifications() { return specifications; }

    public void setSlug(String slug) { this.slug = slug; }
    public void setName(String name) { this.name = name; }
    public void setCategory(String category) { this.category = category; }
    public void setTagline(String tagline) { this.tagline = tagline; }
    public void setBasePriceInr(int basePriceInr) { this.basePriceInr = basePriceInr; }
    public void setRangeKm(int rangeKm) { this.rangeKm = rangeKm; }
    public void setTopSpeedKmh(int topSpeedKmh) { this.topSpeedKmh = topSpeedKmh; }
    public void setSprint040(String sprint040) { this.sprint040 = sprint040; }
    public void setActive(boolean active) { this.active = active; }
}
