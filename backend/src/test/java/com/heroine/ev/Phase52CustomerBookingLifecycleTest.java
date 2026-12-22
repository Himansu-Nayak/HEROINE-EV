package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.SessionAuthFilter;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.BookingOtpGrantService;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.RoleRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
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

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase52CustomerBookingLifecycleTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private BookingOtpGrantService otpGrantService;

    private Cookie seedAndLoginCustomer(String email, String firstName) throws Exception {
        if (userRepository.findByNormalizedEmail(email).isEmpty()) {
            Role custRole = roleRepository.findByCode("CUSTOMER").orElseThrow();
            User u = new User();
            u.setFirstName(firstName);
            u.setLastName("Odisha");
            u.setEmail(email);
            u.setNormalizedEmail(email);
            u.setPasswordHash(passwordEncoder.encode("Odisha#Ride2026"));
            u.setStatus("ACTIVE");
            u.setEmailVerified(true);
            u.getRoles().add(custRole);
            userRepository.saveAndFlush(u);
        }
        Cookie cookie = mockMvc.perform(post("/api/v1/auth/login")
                        .with(req -> { req.setRemoteAddr("10.52.0.1"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest(email, "Odisha#Ride2026"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(cookie);
        return cookie;
    }

    @Test
    void customerCanRescheduleAndCancelOwnBookingWithStrictOwnershipIsolation() throws Exception {
        Cookie ownerCookie = seedAndLoginCustomer("owner.p52@heroine-ev.local", "Ananya");
        Cookie otherCookie = seedAndLoginCustomer("other.p52@heroine-ev.local", "Vikram");

        String initialDate = LocalDate.now().plusDays(2).toString();
        String rescheduledDate = LocalDate.now().plusDays(5).toString();
        String pastDate = LocalDate.now().minusDays(1).toString();

        String rideGrant = otpGrantService.issueGrantForTest("owner.p52@heroine-ev.local", "TEST_RIDE", java.time.Instant.now().plusSeconds(600));
        var createReq = new TestRideDtos.CreateTestRideRequest(
                "pulse-s", "Pulse S // Hyper Dual-Pack", "doorstep", "Bhubaneswar",
                "Patia, Bhubaneswar", null, initialDate, "11:00 AM (Preferred)",
                "Ananya Odisha", "9876543210", "owner.p52@heroine-ev.local", rideGrant
        );

        MvcResult createRes = mockMvc.perform(post("/api/v1/test-rides")
                        .cookie(ownerCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("SCHEDULED"))
                .andReturn();

        String passCode = objectMapper.readTree(createRes.getResponse().getContentAsString())
                .path("data").path("passCode").asText();

        // Reschedule to past date rejected
        mockMvc.perform(post("/api/v1/account/test-rides/" + passCode + "/reschedule")
                        .cookie(ownerCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TestRideDtos.RescheduleTestRideRequest(pastDate, "03:30 PM (Preferred)"))))
                .andExpect(status().isBadRequest());

        // Different customer cannot reschedule or cancel another customer's booking
        mockMvc.perform(post("/api/v1/account/test-rides/" + passCode + "/reschedule")
                        .cookie(otherCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TestRideDtos.RescheduleTestRideRequest(rescheduledDate, "03:30 PM (Preferred)"))))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/v1/account/test-rides/" + passCode + "/cancel")
                        .cookie(otherCookie)
                        .header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isNotFound());

        // Owner reschedules to valid future date
        mockMvc.perform(post("/api/v1/account/test-rides/" + passCode + "/reschedule")
                        .cookie(ownerCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TestRideDtos.RescheduleTestRideRequest(rescheduledDate, "03:30 PM (Preferred)"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.slotDate").value(rescheduledDate))
                .andExpect(jsonPath("$.data.slotTime").value("03:30 PM (Preferred)"))
                .andExpect(jsonPath("$.data.status").value("SCHEDULED"));

        // Owner cancels own booking
        mockMvc.perform(post("/api/v1/account/test-rides/" + passCode + "/cancel")
                        .cookie(ownerCookie)
                        .header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"));

        // Terminal state cannot be cancelled or rescheduled again
        mockMvc.perform(post("/api/v1/account/test-rides/" + passCode + "/cancel")
                        .cookie(ownerCookie)
                        .header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/v1/account/test-rides/" + passCode + "/reschedule")
                        .cookie(ownerCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TestRideDtos.RescheduleTestRideRequest(rescheduledDate, "05:30 PM (Preferred)"))))
                .andExpect(status().isConflict());
    }
}
