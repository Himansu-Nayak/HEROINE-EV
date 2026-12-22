package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.SessionAuthFilter;
import com.heroine.ev.crm.CrmDtos;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.BookingOtpGrantService;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.RoleRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import com.heroine.ev.reservation.ReservationDtos;
import com.heroine.ev.testride.TestRideDtos;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase16BusinessIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private BookingOtpGrantService otpGrantService;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void dealersInquiriesTestRidesReservationsAndAdminPipelineWorkEndToEnd() throws Exception {
        // 1. Public dealer directory enforces Odisha-only policy (excludes V6 Bengaluru/Delhi/Mumbai demo rows)
        mockMvc.perform(get("/api/v1/dealers").param("city", "Bengaluru"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));

        mockMvc.perform(get("/api/v1/dealers/indiranagar"))
                .andExpect(status().isNotFound());

        // 2. Public inquiry -> CRM lead + notification event
        var inquiry = new CrmDtos.CreateInquiryRequest(
                "Fleet Demo", "Rohan Rao", "rohan.crm@heroine-ev.local",
                "9876543210", "Bengaluru", "Interested in Pulse S flagship delivery timeline."
        );
        MvcResult inqRes = mockMvc.perform(post("/api/v1/inquiries")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(inquiry)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("NEW"))
                .andReturn();
        String leadId = objectMapper.readTree(inqRes.getResponse().getContentAsString()).path("data").path("leadId").asText();

        // 3. Seed customer & admin for authenticated lifecycle
        Role custRole = roleRepository.findByCode("CUSTOMER").orElseThrow();
        Role adminRole = roleRepository.findByCode("ADMIN").orElseThrow();

        User cust = new User();
        cust.setFirstName("Priya");
        cust.setLastName("Nair");
        cust.setEmail("priya.biz@heroine-ev.local");
        cust.setNormalizedEmail("priya.biz@heroine-ev.local");
        cust.setPasswordHash(passwordEncoder.encode("Kinetix#Pulse2026"));
        cust.setStatus("ACTIVE");
        cust.setEmailVerified(true);
        cust.getRoles().add(custRole);
        userRepository.saveAndFlush(cust);

        User admin = new User();
        admin.setFirstName("Biz");
        admin.setLastName("Admin");
        admin.setEmail("biz.admin@heroine-ev.local");
        admin.setNormalizedEmail("biz.admin@heroine-ev.local");
        admin.setPasswordHash(passwordEncoder.encode("Admin#Secure2026"));
        admin.setStatus("ACTIVE");
        admin.setEmailVerified(true);
        admin.getRoles().add(adminRole);
        userRepository.saveAndFlush(admin);

        Cookie custCookie = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest("priya.biz@heroine-ev.local", "Kinetix#Pulse2026"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(custCookie);

        Cookie adminCookie = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest("biz.admin@heroine-ev.local", "Admin#Secure2026"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(adminCookie);

        // 4. Customer books test ride & reserves Pulse S
        String rideGrant = otpGrantService.issueGrantForTest("priya.biz@heroine-ev.local", "TEST_RIDE", java.time.Instant.now().plusSeconds(600));
        var rideReq = new TestRideDtos.CreateTestRideRequest(
                "pulse-s", "Pulse S // Hyper Dual-Pack", "studio", "Bengaluru",
                "HEROINE Space Indiranagar", "indiranagar",
                java.time.LocalDate.now().plusDays(1).toString(), "11:00 AM",
                "Priya Nair", "9876543210", "priya.biz@heroine-ev.local", rideGrant
        );
        MvcResult rideRes = mockMvc.perform(post("/api/v1/test-rides")
                        .cookie(custCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(rideReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("SCHEDULED"))
                .andReturn();
        String passCode = objectMapper.readTree(rideRes.getResponse().getContentAsString()).path("data").path("passCode").asText();

        mockMvc.perform(get("/api/v1/test-rides/pass/" + passCode))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.vehicleSlug").value("pulse-s"));

        String resGrant = otpGrantService.issueGrantForTest("priya.biz@heroine-ev.local", "RESERVATION", java.time.Instant.now().plusSeconds(600));
        var resReq = new ReservationDtos.CreateReservationRequest(
                "pulse-s", "stealth-obsidian", "Bengaluru",
                "Priya Nair", "priya.biz@heroine-ev.local", "9876543210", resGrant
        );
        mockMvc.perform(post("/api/v1/reservations")
                        .cookie(custCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(resReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("HELD"));

        // 5. Customer portal sees own bookings & reservations
        mockMvc.perform(get("/api/v1/account/test-rides").cookie(custCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)));

        mockMvc.perform(get("/api/v1/account/reservations").cookie(custCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)));

        // 6. RBAC: Customer denied admin endpoints; Admin updates lead & views notifications
        mockMvc.perform(get("/api/v1/admin/leads").cookie(custCookie))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/v1/admin/leads/" + leadId + "/status")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"QUALIFIED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("QUALIFIED"));

        mockMvc.perform(get("/api/v1/admin/notifications").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(3))));
    }
}
