package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.SessionAuthFilter;
import com.heroine.ev.dealer.DealerRepository;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.RoleRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import com.heroine.ev.inventory.InventoryDtos;
import com.heroine.ev.vehicle.VehicleRepository;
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
class Phase535InventoryManagementTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private VehicleRepository vehicleRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private Cookie seedAndLogin(String email, String roleCode) throws Exception {
        if (userRepository.findByNormalizedEmail(email).isEmpty()) {
            Role role = roleRepository.findByCode(roleCode).orElseThrow();
            User u = new User();
            u.setFirstName("Inv");
            u.setLastName(roleCode);
            u.setEmail(email);
            u.setNormalizedEmail(email);
            u.setPasswordHash(passwordEncoder.encode("Odisha#Inv2026"));
            u.setStatus("ACTIVE");
            u.setEmailVerified(true);
            u.getRoles().add(role);
            userRepository.saveAndFlush(u);
        }
        Cookie c = mockMvc.perform(post("/api/v1/auth/login")
                        .with(req -> { req.setRemoteAddr("10.53.5.1"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest(email, "Odisha#Inv2026"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(c);
        return c;
    }

    @Test
    void inventoryLifecycleEnforcesRbacNonNegativeStockDuplicateGuardAndAuditHistory() throws Exception {
        Cookie custCookie = seedAndLogin("inv.cust.p535@heroine-ev.local", "CUSTOMER");
        Cookie adminCookie = seedAndLogin("inv.admin.p535@heroine-ev.local", "ADMIN");

        mockMvc.perform(get("/api/v1/admin/inventory")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/admin/inventory").cookie(custCookie)).andExpect(status().isForbidden());

        var dealerId = dealerRepository.findAll().get(0).getId();
        var vehicleId = vehicleRepository.findAll().get(0).getId();

        var createReq = new InventoryDtos.CreateInventoryRequest(
                dealerId, vehicleId, "stealth-black", 3, "Initial stock seed"
        );
        MvcResult created = mockMvc.perform(post("/api/v1/admin/inventory")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.availableQty").value(3))
                .andExpect(jsonPath("$.data.status").value("UNVERIFIED"))
                .andReturn();
        String invId = objectMapper.readTree(created.getResponse().getContentAsString())
                .path("data").path("id").asText();

        // Duplicate rejected (409)
        mockMvc.perform(post("/api/v1/admin/inventory")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isConflict());

        // Negative stock rejected (400)
        mockMvc.perform(post("/api/v1/admin/inventory/" + invId + "/adjust")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new InventoryDtos.AdjustInventoryRequest(-10, "Invalid removal"))))
                .andExpect(status().isBadRequest());

        // Valid adjustment (+5 -> 8)
        mockMvc.perform(post("/api/v1/admin/inventory/" + invId + "/adjust")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new InventoryDtos.AdjustInventoryRequest(5, "New batch received"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.availableQty").value(8));

        // Immutable movements recorded (initial + adjustment = 2)
        mockMvc.perform(get("/api/v1/admin/inventory/" + invId + "/movements").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)));

        // Status transition & invalid status check
        mockMvc.perform(patch("/api/v1/admin/inventory/" + invId + "/status")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new InventoryDtos.UpdateInventoryStatusRequest("ACTIVE"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ACTIVE"));

        mockMvc.perform(patch("/api/v1/admin/inventory/" + invId + "/status")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new InventoryDtos.UpdateInventoryStatusRequest("BOGUS"))))
                .andExpect(status().isBadRequest());
    }
}
