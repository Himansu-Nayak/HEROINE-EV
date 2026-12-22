package com.heroine.ev;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.RateLimitExceededException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.common.security.RateLimiterService;
import com.heroine.ev.crm.CrmDtos;
import com.heroine.ev.crm.CrmService;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.AuthService;
import com.heroine.ev.identity.BookingOtpGrantService;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.RoleRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import com.heroine.ev.reservation.Reservation;
import com.heroine.ev.reservation.ReservationDtos;
import com.heroine.ev.reservation.ReservationRepository;
import com.heroine.ev.reservation.ReservationService;
import com.heroine.ev.testride.TestRideDtos;
import com.heroine.ev.testride.TestRideService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase41BackendAssuranceTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private AuthService authService;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private ReservationService reservationService;
    @Autowired private ReservationRepository reservationRepository;
    @Autowired private TestRideService testRideService;
    @Autowired private BookingOtpGrantService otpGrantService;
    @Autowired private CrmService crmService;
    @Autowired private RateLimiterService rateLimiterService;

    private Cookie registerAndLogin(String email, String roleCode) throws Exception {
        String pass = "Heroine!Pass41";
        authService.register(new AuthDtos.RegisterRequest("Phase41", "User", email, null, pass, true), "127.0.0.1");
        User u = userRepository.findWithRolesByNormalizedEmail(email.toLowerCase()).orElseThrow();
        u.setEmailVerified(true);
        u.setStatus("ACTIVE");
        if (!"CUSTOMER".equals(roleCode)) {
            Role role = roleRepository.findByCode(roleCode).orElseThrow();
            u.getRoles().add(role);
        }
        userRepository.save(u);

        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .with(r -> { r.setRemoteAddr("10.41.0.10"); return r; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Requested-With", "HEROINE-EV")
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + pass + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        Cookie c = res.getResponse().getCookie("HEROINE_SESSION");
        assertNotNull(c);
        return c;
    }

    @Test
    void reservationStateMachineEnforcesValidAndTerminalTransitions() {
        String email = "p41.res." + UUID.randomUUID() + "@heroine-ev.local";
        String g1 = otpGrantService.issueGrantForTest(email, "RESERVATION", Instant.now().plusSeconds(600));
        ReservationDtos.ReservationView held = reservationService.createReservation(
                new ReservationDtos.CreateReservationRequest(
                        "pulse-s", "stealth-obsidian", "Bhubaneswar", "P41 Rider", email, "9876543210", g1
                ),
                null,
                "127.0.0.1"
        );
        assertEquals("HELD", held.status());

        assertThrows(BadRequestException.class,
                () -> reservationService.updateStatus(held.id(), "INVALID_STATE", null));

        ReservationDtos.ReservationView confirmed = reservationService.updateStatus(held.id(), "CONFIRMED", null);
        assertEquals("CONFIRMED", confirmed.status());

        ReservationDtos.ReservationView cancelled = reservationService.updateStatus(held.id(), "CANCELLED", null);
        assertEquals("CANCELLED", cancelled.status());

        assertThrows(ConflictException.class,
                () -> reservationService.updateStatus(held.id(), "CONFIRMED", null));

        // Overdue HELD reservation expires via expireOverdueHolds and cannot be confirmed afterward
        String g2 = otpGrantService.issueGrantForTest("od." + email, "RESERVATION", Instant.now().plusSeconds(600));
        ReservationDtos.ReservationView overdue = reservationService.createReservation(
                new ReservationDtos.CreateReservationRequest(
                        "apex-gt", "kinetic-green", "Cuttack", "P41 Overdue", "od." + email, "9876543211", g2
                ),
                null,
                "127.0.0.2"
        );
        Reservation entity = reservationRepository.findById(overdue.id()).orElseThrow();
        entity.setHoldExpiresAt(Instant.now().minus(1, ChronoUnit.HOURS));
        reservationRepository.save(entity);

        int expiredCount = reservationService.expireOverdueHolds(null);
        assertTrue(expiredCount >= 1);
        assertThrows(ConflictException.class,
                () -> reservationService.updateStatus(overdue.id(), "CONFIRMED", null));
        assertNotNull(reservationService.searchAdmin("EXPIRED", "Overdue", 0, 10));
    }

    @Test
    void testRideStateMachineAndValidationAreEnforced() {
        String email = "p41.tr." + UUID.randomUUID() + "@heroine-ev.local";
        String tomorrow = LocalDate.now().plusDays(1).toString();

        assertThrows(BadRequestException.class,
                () -> testRideService.createBooking(
                        new TestRideDtos.CreateTestRideRequest(
                                "pulse-s", "Hyper", "studio", "Bengaluru", "Studio", null,
                                "bad-date", "11:00 AM", "P41 Rider", "9876543210", email,
                                otpGrantService.issueGrantForTest(email, "TEST_RIDE", Instant.now().plusSeconds(600))
                        ), null, "127.0.0.3"
                ));

        assertThrows(BadRequestException.class,
                () -> testRideService.createBooking(
                        new TestRideDtos.CreateTestRideRequest(
                                "pulse-s", "Hyper", "studio", "Bengaluru", "Studio", null,
                                LocalDate.now().minusDays(1).toString(), "11:00 AM", "P41 Rider", "9876543210", email,
                                otpGrantService.issueGrantForTest(email, "TEST_RIDE", Instant.now().plusSeconds(600))
                        ), null, "127.0.0.3"
                ));

        TestRideDtos.TestRideView scheduled = testRideService.createBooking(
                new TestRideDtos.CreateTestRideRequest(
                        "pulse-s", "Hyper", "studio", "Bengaluru", "Studio", null,
                        tomorrow, "11:00 AM", "P41 Rider", "9876543210", email,
                        otpGrantService.issueGrantForTest(email, "TEST_RIDE", Instant.now().plusSeconds(600))
                ), null, "127.0.0.3"
        );
        assertEquals("SCHEDULED", scheduled.status());
        assertEquals(scheduled.id(), testRideService.getByPassCode(scheduled.passCode()).id());
        assertThrows(ResourceNotFoundException.class, () -> testRideService.getByPassCode("HRN-NOT-FOUND"));
        assertThrows(BadRequestException.class, () -> testRideService.updateStatus(scheduled.id(), "BOGUS", null));

        TestRideDtos.TestRideView completed = testRideService.updateStatus(scheduled.id(), "COMPLETED", null);
        assertEquals("COMPLETED", completed.status());
        assertThrows(ConflictException.class,
                () -> testRideService.updateStatus(scheduled.id(), "CANCELLED", null));
        assertNotNull(testRideService.searchAdmin("COMPLETED", "P41", 0, 10));
    }

    @Test
    void crmLifecycleAndInvalidTransitionsAreEnforced() {
        CrmDtos.InquiryReceipt lead = crmService.submitInquiry(
                new CrmDtos.CreateInquiryRequest("Vehicle Inquiry", "CRM P41", "crm41@heroine-ev.local", "9876543210", "Puri", "Testing full CRM lifecycle and rollback guards."),
                null,
                "127.0.0.4"
        );
        HeroinePrincipal adminPrincipal = new HeroinePrincipal(
                null, UUID.randomUUID(), "crm41.admin@heroine-ev.local",
                Set.of("ADMIN"), Set.of("ADMIN_USER_READ", "ADMIN_USER_UPDATE")
        );
        assertEquals("NEW", lead.status());
        assertThrows(BadRequestException.class, () -> crmService.updateLeadStatus(lead.leadId(), "BAD_STATUS", adminPrincipal));
        assertThrows(BadRequestException.class, () -> crmService.addNote(lead.leadId(), new CrmDtos.CreateLeadNoteRequest("INVALID", "note"), adminPrincipal));
        assertThrows(ResourceNotFoundException.class, () -> crmService.assignLead(lead.leadId(), UUID.randomUUID(), adminPrincipal));

        CrmDtos.LeadAdminView contacted = crmService.updateLeadStatus(lead.leadId(), "CONTACTED", adminPrincipal);
        assertEquals("CONTACTED", contacted.status());
        CrmDtos.LeadNoteView note = crmService.addNote(lead.leadId(), new CrmDtos.CreateLeadNoteRequest("CALL", "Spoke with customer"), adminPrincipal);
        assertEquals("CALL", note.noteType());
        assertTrue(crmService.getLeadDetail(lead.leadId(), adminPrincipal).notes().size() >= 2);
        assertFalse(crmService.listLeads("CONTACTED", adminPrincipal).isEmpty());
        assertNotNull(crmService.searchAdmin("CONTACTED", "CRM", 0, 10, adminPrincipal));
    }

    @Test
    void zeroTrustAuthorizationAndErrorHandlersRejectUnauthorizedAccess() throws Exception {
        String custAEmail = "p41.a." + UUID.randomUUID() + "@heroine-ev.local";
        String custBEmail = "p41.b." + UUID.randomUUID() + "@heroine-ev.local";
        String dealerEmail = "p41.dlr." + UUID.randomUUID() + "@heroine-ev.local";

        Cookie cookieA = registerAndLogin(custAEmail, "CUSTOMER");
        Cookie cookieB = registerAndLogin(custBEmail, "CUSTOMER");
        Cookie dealerCookie = registerAndLogin(dealerEmail, "DEALER_ADMIN");

        User userA = userRepository.findByNormalizedEmail(custAEmail.toLowerCase()).orElseThrow();
        HeroinePrincipal principalA = new HeroinePrincipal(userA.getId(), UUID.randomUUID(), userA.getEmail(), Set.of("CUSTOMER"), Set.of("CUSTOMER_PROFILE_READ"));

        ReservationDtos.ReservationView resA = reservationService.createReservation(
                new ReservationDtos.CreateReservationRequest(
                        "veloce-urban", "crisp-white", "Bhubaneswar", "Cust A", custAEmail, "9876543210",
                        otpGrantService.issueGrantForTest(custAEmail, "RESERVATION", Instant.now().plusSeconds(600))
                ),
                principalA, "127.0.0.5"
        );
        CrmDtos.InquiryReceipt leadA = crmService.submitInquiry(
                new CrmDtos.CreateInquiryRequest("Support", "Cust A", custAEmail, "9876543210", "Bhubaneswar", "Cross-customer object ownership test inquiry."),
                principalA, "127.0.0.5"
        );

        // Customer B cannot access Customer A's reservations or platform admin lead/reservation mutation endpoints
        MvcResult resListB = mockMvc.perform(get("/api/v1/account/reservations").cookie(cookieB))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode arrB = objectMapper.readTree(resListB.getResponse().getContentAsString()).path("data");
        assertEquals(0, arrB.size());

        mockMvc.perform(patch("/api/v1/admin/reservations/" + resA.id() + "/status")
                        .cookie(cookieB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Requested-With", "HEROINE-EV")
                        .content("{\"status\":\"CONFIRMED\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/leads/" + leadA.leadId()).cookie(cookieB))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/users").cookie(dealerCookie))
                .andExpect(status().isForbidden());

        // Customer A updates profile & tests wrong password rejection -> 401
        mockMvc.perform(put("/api/v1/account/profile")
                        .cookie(cookieA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Requested-With", "HEROINE-EV")
                        .content("{\"firstName\":\"Updated\",\"lastName\":\"Rider\",\"phone\":\"9876543299\",\"preferredCity\":\"Cuttack\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.preferredCity").value("Cuttack"));

        mockMvc.perform(put("/api/v1/account/password")
                        .cookie(cookieA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Requested-With", "HEROINE-EV")
                        .content("{\"currentPassword\":\"WrongPass!1\",\"newPassword\":\"Heroine!New41\"}"))
                .andExpect(status().isUnauthorized());

        // Malformed JSON -> 400 without stack trace leakage
        mockMvc.perform(post("/api/v1/inquiries")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Requested-With", "HEROINE-EV")
                        .content("{broken-json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("BAD_REQUEST"));

        // RateLimiterService enforces limit
        String rlKey = "p41-rl-" + UUID.randomUUID();
        rateLimiterService.checkLimit(rlKey, 2, 60);
        rateLimiterService.checkLimit(rlKey, 2, 60);
        assertThrows(RateLimitExceededException.class, () -> rateLimiterService.checkLimit(rlKey, 2, 60));
    }
}
