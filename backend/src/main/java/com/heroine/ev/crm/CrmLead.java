package com.heroine.ev.crm;

import com.heroine.ev.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "crm_leads")
public class CrmLead extends BaseEntity {

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "assigned_to_user_id")
    private UUID assignedToUserId;

    @Column(name = "dealer_id")
    private UUID dealerId;

    @Column(name = "interested_vehicle_slug", length = 80)
    private String interestedVehicleSlug;

    @Column(name = "notes_count", nullable = false)
    private int notesCount = 0;

    @Column(name = "last_activity_at")
    private Instant lastActivityAt;

    @Column(name = "source", nullable = false, length = 48)
    private String source;

    @Column(name = "topic", nullable = false, length = 80)
    private String topic;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(name = "email", nullable = false, length = 255)
    private String email;

    @Column(name = "phone", length = 32)
    private String phone;

    @Column(name = "city", length = 80)
    private String city;

    @Column(name = "message", length = 1000)
    private String message;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "NEW";

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public UUID getAssignedToUserId() { return assignedToUserId; }
    public void setAssignedToUserId(UUID assignedToUserId) { this.assignedToUserId = assignedToUserId; }
    public UUID getDealerId() { return dealerId; }
    public void setDealerId(UUID dealerId) { this.dealerId = dealerId; }
    public String getInterestedVehicleSlug() { return interestedVehicleSlug; }
    public void setInterestedVehicleSlug(String interestedVehicleSlug) { this.interestedVehicleSlug = interestedVehicleSlug; }
    public int getNotesCount() { return notesCount; }
    public void setNotesCount(int notesCount) { this.notesCount = notesCount; }
    public Instant getLastActivityAt() { return lastActivityAt; }
    public void setLastActivityAt(Instant lastActivityAt) { this.lastActivityAt = lastActivityAt; }
}
