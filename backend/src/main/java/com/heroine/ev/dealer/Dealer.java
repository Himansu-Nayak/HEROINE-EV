package com.heroine.ev.dealer;

import com.heroine.ev.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "dealers")
public class Dealer extends BaseEntity {

    @Column(name = "slug", nullable = false, unique = true, length = 80)
    private String slug;

    @Column(name = "name", nullable = false, length = 160)
    private String name;

    @Column(name = "city", nullable = false, length = 80)
    private String city;

    @Column(name = "address", nullable = false, length = 255)
    private String address;

    @Column(name = "phone", length = 32)
    private String phone;

    @Column(name = "operating_hours", nullable = false, length = 120)
    private String operatingHours;

    @Column(name = "is_flagship", nullable = false)
    private boolean flagship = false;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getOperatingHours() { return operatingHours; }
    public void setOperatingHours(String operatingHours) { this.operatingHours = operatingHours; }
    public boolean isFlagship() { return flagship; }
    public void setFlagship(boolean flagship) { this.flagship = flagship; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
