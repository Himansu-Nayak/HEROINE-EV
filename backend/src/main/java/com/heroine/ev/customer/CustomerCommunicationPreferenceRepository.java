package com.heroine.ev.customer;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface CustomerCommunicationPreferenceRepository extends JpaRepository<CustomerCommunicationPreference, UUID> {
}
