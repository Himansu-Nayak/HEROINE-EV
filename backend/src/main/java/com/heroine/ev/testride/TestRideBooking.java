package com.heroine.ev.testride;

import com.heroine.ev.common.entity.BaseEntity;
import com.heroine.ev.dealer.Dealer;
import com.heroine.ev.vehicle.Vehicle;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.util.UUID;

@Entity
@Table(name = "test_ride_bookings")
public class TestRideBooking extends BaseEntity {

    @Column(name = "pass_code", nullable = false, unique = true, length = 32)
    private String passCode;

    @Column(name = "user_id")
    private UUID userId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vehicle_id", nullable = false)
    private Vehicle vehicle;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dealer_id")
    private Dealer dealer;

    @Column(name = "variant_name", nullable = false, length = 120)
    private String variantName;

    @Column(name = "experience_mode", nullable = false, length = 32)
    private String experienceMode;

    @Column(name = "city", nullable = false, length = 80)
    private String city;

    @Column(name = "location_name", nullable = false, length = 200)
    private String locationName;

    @Column(name = "slot_date", nullable = false, length = 32)
    private String slotDate;

    @Column(name = "slot_time", nullable = false, length = 32)
    private String slotTime;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(name = "phone", nullable = false, length = 32)
    private String phone;

    @Column(name = "email", nullable = false, length = 255)
    private String email;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "SCHEDULED";

    public String getPassCode() { return passCode; }
    public void setPassCode(String passCode) { this.passCode = passCode; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public Vehicle getVehicle() { return vehicle; }
    public void setVehicle(Vehicle vehicle) { this.vehicle = vehicle; }
    public Dealer getDealer() { return dealer; }
    public void setDealer(Dealer dealer) { this.dealer = dealer; }
    public String getVariantName() { return variantName; }
    public void setVariantName(String variantName) { this.variantName = variantName; }
    public String getExperienceMode() { return experienceMode; }
    public void setExperienceMode(String experienceMode) { this.experienceMode = experienceMode; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getLocationName() { return locationName; }
    public void setLocationName(String locationName) { this.locationName = locationName; }
    public String getSlotDate() { return slotDate; }
    public void setSlotDate(String slotDate) { this.slotDate = slotDate; }
    public String getSlotTime() { return slotTime; }
    public void setSlotTime(String slotTime) { this.slotTime = slotTime; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
