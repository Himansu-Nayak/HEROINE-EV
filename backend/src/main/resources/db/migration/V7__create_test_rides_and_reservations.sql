-- V7: Test Ride Bookings & Vehicle Reservations

CREATE TABLE test_ride_bookings (
    id              UUID PRIMARY KEY,
    pass_code       VARCHAR(32)  NOT NULL,
    user_id         UUID,
    vehicle_id      UUID         NOT NULL,
    dealer_id       UUID,
    variant_name    VARCHAR(120) NOT NULL,
    experience_mode VARCHAR(32)  NOT NULL,
    city            VARCHAR(80)  NOT NULL,
    location_name   VARCHAR(200) NOT NULL,
    slot_date       VARCHAR(32)  NOT NULL,
    slot_time       VARCHAR(32)  NOT NULL,
    full_name       VARCHAR(120) NOT NULL,
    phone           VARCHAR(32)  NOT NULL,
    email           VARCHAR(255) NOT NULL,
    status          VARCHAR(32)  NOT NULL DEFAULT 'SCHEDULED',
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_test_rides_pass_code UNIQUE (pass_code),
    CONSTRAINT fk_test_rides_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_test_rides_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles (id),
    CONSTRAINT fk_test_rides_dealer FOREIGN KEY (dealer_id) REFERENCES dealers (id),
    CONSTRAINT chk_test_rides_mode CHECK (experience_mode IN ('studio', 'doorstep')),
    CONSTRAINT chk_test_rides_status CHECK (status IN ('SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'))
);

CREATE INDEX idx_test_rides_user ON test_ride_bookings (user_id);
CREATE INDEX idx_test_rides_email ON test_ride_bookings (email);

CREATE TABLE reservations (
    id               UUID PRIMARY KEY,
    reservation_code VARCHAR(32)  NOT NULL,
    user_id          UUID,
    vehicle_id       UUID         NOT NULL,
    variant_id       UUID,
    colorway_slug    VARCHAR(64)  NOT NULL,
    city             VARCHAR(80)  NOT NULL,
    full_name        VARCHAR(120) NOT NULL,
    email            VARCHAR(255) NOT NULL,
    phone            VARCHAR(32)  NOT NULL,
    status           VARCHAR(32)  NOT NULL DEFAULT 'HELD',
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_reservations_code UNIQUE (reservation_code),
    CONSTRAINT fk_reservations_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_reservations_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles (id),
    CONSTRAINT fk_reservations_variant FOREIGN KEY (variant_id) REFERENCES vehicle_variants (id),
    CONSTRAINT chk_reservations_status CHECK (status IN ('HELD', 'CONFIRMED', 'CANCELLED'))
);

CREATE INDEX idx_reservations_user ON reservations (user_id);
CREATE INDEX idx_reservations_email ON reservations (email);
