package com.heroine.ev.reservation;

import com.heroine.ev.notification.NotificationMetricsService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class ReservationExpiryScheduler {

    private static final Logger log = LoggerFactory.getLogger(ReservationExpiryScheduler.class);

    private final ReservationService reservationService;
    private final NotificationMetricsService metricsService;

    public ReservationExpiryScheduler(
            ReservationService reservationService,
            NotificationMetricsService metricsService
    ) {
        this.reservationService = reservationService;
        this.metricsService = metricsService;
    }

    @Scheduled(fixedDelayString = "${app.reservations.expiry-interval-ms:60000}")
    public void expireOverdueHolds() {
        int count = reservationService.expireOverdueHolds(null);
        if (count > 0) {
            metricsService.recordExpiredReservations(count);
            log.info("Automatic reservation expiry processed {} overdue HELD reservations", count);
        }
    }
}
