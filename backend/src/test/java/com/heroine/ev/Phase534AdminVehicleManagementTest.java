package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.SessionAuthFilter;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.RoleRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import com.heroine.ev.vehicle.VehicleDtos;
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

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase534AdminVehicleManagementTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private Cookie seedAndLogin(String email, String roleCode) throws Exception {
        if (userRepository.findByNormalizedEmail(email).isEmpty()) {
            Role role = roleRepository.findByCode(roleCode).orElseThrow();
            User u = new User();
            u.setFirstName("Test");
            u.setLastName(roleCode);
            u.setEmail(email);
            u.setNormalizedEmail(email);
            u.setPasswordHash(passwordEncoder.encode("Odisha#Veh2026"));
            u.setStatus("ACTIVE");
            u.setEmailVerified(true);
            u.getRoles().add(role);
            userRepository.saveAndFlush(u);
        }
        Cookie c = mockMvc.perform(post("/api/v1/auth/login")
                        .with(req -> { req.setRemoteAddr("10.53.4.1"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest(email, "Odisha#Veh2026"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(c);
        return c;
    }

    @Test
    void adminVehicleCrudEnforcesRbacValidationAndPublicVisibility() throws Exception {
        Cookie custCookie = seedAndLogin("veh.cust.p534@heroine-ev.local", "CUSTOMER");
        Cookie adminCookie = seedAndLogin("veh.admin.p534@heroine-ev.local", "ADMIN");

        // Anonymous 401 & Customer 403
        mockMvc.perform(get("/api/v1/admin/vehicles")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/admin/vehicles").cookie(custCookie)).andExpect(status().isForbidden());

        var createReq = new VehicleDtos.CreateVehicleRequest(
                "odisha-sprint", "HEROINE Odisha Sprint", "Urban",
                "Built for daily Odisha commutes", 119000, 140, 82, "3.1s"
        );
        MvcResult created = mockMvc.perform(post("/api/v1/admin/vehicles")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.slug").value("odisha-sprint"))
                .andExpect(jsonPath("$.data.active").value(true))
                .andReturn();
        String id = objectMapper.readTree(created.getResponse().getContentAsString())
                .path("data").path("id").asText();

        // Duplicate slug rejected (409)
        mockMvc.perform(post("/api/v1/admin/vehicles")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isConflict());

        // Visible publicly
        mockMvc.perform(get("/api/v1/vehicles/odisha-sprint"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.basePriceInr").value(119000));

        // Update propagates to public endpoint
        var updateReq = new VehicleDtos.UpdateVehicleRequest(
                "HEROINE Odisha Sprint Pro", "Urban",
                "Upgraded Odisha commuter", 124000, 155, 85, "2.9s"
        );
        mockMvc.perform(put("/api/v1/admin/vehicles/" + id)
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.basePriceInr").value(124000));

        mockMvc.perform(get("/api/v1/vehicles/odisha-sprint"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("HEROINE Odisha Sprint Pro"));

        // Deactivate hides from public API (404), preserves in admin API
        mockMvc.perform(patch("/api/v1/admin/vehicles/" + id + "/status")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new VehicleDtos.UpdateVehicleStatusRequest(false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.active").value(false));

        mockMvc.perform(get("/api/v1/vehicles/odisha-sprint"))
                .andExpect(status().isNotFound());

        // Reactivate restores public visibility
        mockMvc.perform(patch("/api/v1/admin/vehicles/" + id + "/status")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new VehicleDtos.UpdateVehicleStatusRequest(true))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.active").value(true));

        mockMvc.perform(get("/api/v1/vehicles/odisha-sprint"))
                .andExpect(status().isOk());
    }
}
