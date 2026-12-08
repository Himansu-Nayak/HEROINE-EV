package com.heroine.ev.reservation;

import com.heroine.ev.common.entity.BaseEntity;
import com.heroine.ev.vehicle.Vehicle;
import com.heroine.ev.vehicle.VehicleVariant;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "reservations")
public class Reservation extends BaseEntity {

    @Column(name = "reservation_code", nullable = false, unique = true, length = 32)
    private String reservationCode;

    @Column(name = "user_id")
    private UUID userId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vehicle_id", nullable = false)
    private Vehicle vehicle;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "variant_id")
    private VehicleVariant variant;

    @Column(name = "colorway_slug", nullable = false, length = 64)
    private String colorwaySlug;

    @Column(name = "city", nullable = false, length = 80)
    private String city;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(name = "email", nullable = false, length = 255)
    private String email;

    @Column(name = "phone", nullable = false, length = 32)
    private String phone;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "HELD";

    @Column(name = "hold_expires_at")
    private Instant holdExpiresAt;

    @Column(name = "dealer_id")
    private UUID dealerId;

    public String getReservationCode() { return reservationCode; }
    public void setReservationCode(String reservationCode) { this.reservationCode = reservationCode; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public Vehicle getVehicle() { return vehicle; }
    public void setVehicle(Vehicle vehicle) { this.vehicle = vehicle; }
    public VehicleVariant getVariant() { return variant; }
    public void setVariant(VehicleVariant variant) { this.variant = variant; }
    public String getColorwaySlug() { return colorwaySlug; }
    public void setColorwaySlug(String colorwaySlug) { this.colorwaySlug = colorwaySlug; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getHoldExpiresAt() { return holdExpiresAt; }
    public void setHoldExpiresAt(Instant holdExpiresAt) { this.holdExpiresAt = holdExpiresAt; }
    public UUID getDealerId() { return dealerId; }
    public void setDealerId(UUID dealerId) { this.dealerId = dealerId; }
}
