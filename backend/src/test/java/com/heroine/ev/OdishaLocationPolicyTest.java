package com.heroine.ev;

import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.dealer.DealerDtos;
import com.heroine.ev.dealer.DealerService;
import com.heroine.ev.dealer.OdishaLocationPolicy;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class OdishaLocationPolicyTest {

    @Autowired
    private DealerService dealerService;

    @Test
    void publicDealerEndpointsExcludeNonOdishaAndDemoRecords() {
        List<DealerDtos.DealerView> allPublic = dealerService.listDealers(null);
        assertTrue(allPublic.stream().noneMatch(d ->
                "Bengaluru".equalsIgnoreCase(d.city())
                        || "Bangalore".equalsIgnoreCase(d.city())
                        || "Delhi".equalsIgnoreCase(d.city())
                        || "Mumbai".equalsIgnoreCase(d.city())
                        || d.name().contains("(Demo Location)")));

        assertTrue(dealerService.listDealers("Bengaluru").isEmpty());
        assertTrue(dealerService.listDealers("Bangalore").isEmpty());
        assertTrue(dealerService.listDealers("Delhi").isEmpty());

        assertThrows(ResourceNotFoundException.class, () -> dealerService.getBySlug("indiranagar"));
        assertThrows(ResourceNotFoundException.class, () -> dealerService.getBySlug("koramangala"));
        assertThrows(ResourceNotFoundException.class, () -> dealerService.getBySlug("connaught-place"));
        assertThrows(ResourceNotFoundException.class, () -> dealerService.getBySlug("bandra-west"));
    }

    @Test
    void adminHistoricalAccessPreservedWhileActivatingNonOdishaIsBlocked() {
        List<DealerDtos.DealerView> adminList = dealerService.listAdminDealers(null, null, null);
        assertTrue(adminList.stream().anyMatch(d -> "indiranagar".equals(d.slug())));

        DealerDtos.DealerView indiranagar = adminList.stream()
                .filter(d -> "indiranagar".equals(d.slug()))
                .findFirst()
                .orElseThrow();

        assertThrows(BadRequestException.class, () ->
                dealerService.updateStatus(indiranagar.id(), true, UUID.randomUUID()));

        DealerDtos.DealerView deactivated = dealerService.updateStatus(indiranagar.id(), false, UUID.randomUUID());
        assertFalse(deactivated.active());
    }

    @Test
    void rejectsNonOdishaAndAllowsVerifiedOdishaDealerCreation() {
        assertThrows(BadRequestException.class, () -> dealerService.createDealer(
                new DealerDtos.CreateDealerRequest(
                        "whitefield-test", "HEROINE Whitefield", "Bengaluru",
                        "ITPL Main Road, Bengaluru, Karnataka", null, "10:00 AM - 8:00 PM", false),
                UUID.randomUUID()));

        assertThrows(BadRequestException.class, () -> dealerService.createDealer(
                new DealerDtos.CreateDealerRequest(
                        "saket-test", "HEROINE Saket", "New Delhi",
                        "Saket District Centre, New Delhi", null, "10:00 AM - 8:00 PM", false),
                UUID.randomUUID()));

        DealerDtos.DealerView created = dealerService.createDealer(
                new DealerDtos.CreateDealerRequest(
                        "bhubaneswar-patia-test", "HEROINE Odisha Hub Patia", "Bhubaneswar",
                        "KIIT Road, Patia, Bhubaneswar, Odisha 751024", null, "10:00 AM - 8:00 PM", true),
                UUID.randomUUID());

        assertTrue(OdishaLocationPolicy.isVerifiedOdishaCity(created.city()));
        assertTrue(dealerService.listDealers(null).stream().anyMatch(d -> "bhubaneswar-patia-test".equals(d.slug())));
        assertEquals("Bhubaneswar", dealerService.getBySlug("bhubaneswar-patia-test").city());
    }
}
