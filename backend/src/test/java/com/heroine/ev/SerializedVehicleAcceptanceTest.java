package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.TokenHashUtil;
import com.heroine.ev.erp.DemoWorkspaceService;
import com.heroine.ev.erp.SerializedVehicleDtos;
import com.heroine.ev.identity.*;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SerializedVehicleAcceptanceTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private AuthSessionRepository sessionRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private Cookie createSessionCookie(String email, String roleCode, boolean demo) {
        User user = userRepository.findWithRolesByNormalizedEmail(email.toLowerCase()).orElseGet(() -> {
            Role role = roleRepository.findByCode(roleCode).orElseThrow();
            User u = new User();
            u.setFirstName("Test");
            u.setLastName(roleCode);
            u.setEmail(email);
            u.setNormalizedEmail(email.toLowerCase());
            u.setPasswordHash(passwordEncoder.encode("StrongPass!2026"));
            u.setStatus("ACTIVE");
            u.setEmailVerified(true);
            u.setDemo(demo);
            u.setRoles(Set.of(role));
            return userRepository.save(u);
        });
        String raw = TokenHashUtil.generateSecureToken();
        AuthSession session = new AuthSession();
        session.setUser(user);
        session.setTokenHash(TokenHashUtil.sha256Hex(raw));
        session.setExpiresAt(Instant.now().plus(1, ChronoUnit.HOURS));
        sessionRepository.save(session);
        return new Cookie("HEROINE_SESSION", raw);
    }

    @Test
    void partJFullSerializedVehicleAcceptanceScenarioAndDemoIsolation() throws Exception {
        Cookie invCookie = createSessionCookie("inv.mgr.571@heroineev.com", "INVENTORY_MANAGER", false);
        Cookie custCookie = createSessionCookie("cust.571@heroineev.com", "CUSTOMER", false);
        Cookie demoInvCookie = createSessionCookie("demo.inv.571@heroineev.com", "INVENTORY_MANAGER", true);

        // Unauthenticated and CUSTOMER access must be rejected
        mockMvc.perform(get("/api/v1/erp/inventory/vehicles"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/erp/inventory/vehicles").cookie(custCookie))
                .andExpect(status().isForbidden());

        // 1. Create source and destination warehouses
        mockMvc.perform(post("/api/v1/erp/inventory/warehouses")
                        .cookie(invCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"WH-571-SRC\",\"name\":\"Odisha Hub Src\",\"city\":\"Bhubaneswar\",\"state\":\"Odisha\",\"warehouseType\":\"CENTRAL\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/v1/erp/inventory/warehouses")
                        .cookie(invCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"WH-571-DST\",\"name\":\"Cuttack Hub Dst\",\"city\":\"Cuttack\",\"state\":\"Odisha\",\"warehouseType\":\"REGIONAL\"}"))
                .andExpect(status().isCreated());

        // 2. Create serial-tracked vehicle SKU
        mockMvc.perform(post("/api/v1/erp/inventory/skus")
                        .cookie(invCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"skuCode\":\"SKU-571-PRIME\",\"name\":\"Heroine Prime 571\",\"category\":\"VEHICLE\",\"unitCostPaise\":10500000,\"sellingPricePaise\":14999000,\"taxRateBps\":500,\"reorderThreshold\":2,\"serialTracked\":true}"))
                .andExpect(status().isCreated());

        // 3 & 4. Register 5 individual scooters with distinct VINs & component serials
        List<String> unitIds = new ArrayList<>();
        for (int i = 1; i <= 5; i++) {
            String payload = """
                {
                  "vin": "VIN-571-OD-000%d",
                  "skuCode": "SKU-571-PRIME",
                  "vehicleModel": "Heroine Prime",
                  "variantName": "Odisha Edition",
                  "colorway": "Obsidian Onyx",
                  "motorSerial": "MTR-571-000%d",
                  "batterySerial": "BAT-571-000%d",
                  "chargerSerial": "CHG-571-000%d",
                  "warehouseCode": "WH-571-SRC",
                  "ownershipType": "COMPANY_OWNED",
                  "acquisitionRef": "PO-571-01"
                }
                """.formatted(i, i, i, i);
            MvcResult res = mockMvc.perform(post("/api/v1/erp/inventory/vehicles")
                            .cookie(invCookie)
                            .header("X-Requested-With", "HEROINE-EV")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(payload))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.data.vin").value("VIN-571-OD-000" + i))
                    .andReturn();
            unitIds.add(objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("id").asText());
        }

        // 5. Confirm 5 physical vehicle-unit records in WH-571-SRC
        mockMvc.perform(get("/api/v1/erp/inventory/vehicles?warehouseCode=WH-571-SRC").cookie(invCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalItems").value(5));

        // 13. Duplicate VIN rejection
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles")
                        .cookie(invCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"vin\":\"VIN-571-OD-0001\",\"skuCode\":\"SKU-571-PRIME\",\"vehicleModel\":\"Heroine Prime\",\"variantName\":\"Odisha Edition\",\"colorway\":\"Obsidian Onyx\",\"motorSerial\":\"MTR-DUP\",\"batterySerial\":\"BAT-DUP\",\"warehouseCode\":\"WH-571-SRC\"}"))
                .andExpect(status().isConflict());

        // 6 & 7. Place unit #1 on QC hold -> 4 available, 1 QC_HOLD
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(0) + "/quality")
                        .cookie(invCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"HOLD\",\"reason\":\"Minor paint inspection\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.inventoryStatus").value("QC_HOLD"))
                .andExpect(jsonPath("$.data.qualityStatus").value("HOLD"));

        // 12. Invalid transfer while on QC_HOLD must be rejected
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(0) + "/transfer")
                        .cookie(invCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetWarehouseCode\":\"WH-571-DST\",\"notes\":\"Should fail on QC hold\"}"))
                .andExpect(status().isBadRequest());

        // 8. Release unit #1 from QC hold
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(0) + "/quality")
                        .cookie(invCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"RELEASE\",\"reason\":\"Paint inspection passed\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.inventoryStatus").value("AVAILABLE"));

        // Invalid lifecycle transition (AVAILABLE -> DELIVERED skipping SOLD/ALLOCATED) must fail
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(0) + "/status")
                        .cookie(invCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetStatus\":\"DELIVERED\",\"notes\":\"Invalid jump\"}"))
                .andExpect(status().isBadRequest());

        // 9 & 10. Transfer 2 scooters to WH-571-DST
        for (int idx = 0; idx < 2; idx++) {
            mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(idx) + "/transfer")
                            .cookie(invCookie)
                            .header("X-Requested-With", "HEROINE-EV")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"targetWarehouseCode\":\"WH-571-DST\",\"notes\":\"Dispatch to Cuttack\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.warehouseCode").value("WH-571-DST"));
        }

        // Verify source=3, destination=2 in real SQL
        Integer srcCnt = jdbc.queryForObject(
                "SELECT COUNT(*) FROM serialized_vehicles v JOIN warehouses w ON w.id = v.warehouse_id WHERE w.code = 'WH-571-SRC'",
                Integer.class);
        Integer dstCnt = jdbc.queryForObject(
                "SELECT COUNT(*) FROM serialized_vehicles v JOIN warehouses w ON w.id = v.warehouse_id WHERE w.code = 'WH-571-DST'",
                Integer.class);
        assertEquals(3, srcCnt);
        assertEquals(2, dstCnt);

        // Component swap preserves previous assignment history
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(0) + "/components/swap")
                        .cookie(invCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"componentType\":\"BATTERY\",\"newSerialNumber\":\"BAT-571-SWAP-01\",\"reason\":\"Upgraded pack\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.batterySerial").value("BAT-571-SWAP-01"));

        // 11. Inspect individual movement history
        mockMvc.perform(get("/api/v1/erp/inventory/vehicles/" + unitIds.get(0)).cookie(invCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.components.length()").value(4))
                .andExpect(jsonPath("$.data.history.length()").value(5));

        // 15. Reconciliation has zero discrepancies
        mockMvc.perform(get("/api/v1/erp/inventory/vehicles/reconcile").cookie(invCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.balanced").value(true));

        // Demo isolation: demo inventory manager sees ONLY demo_workspace units, never VIN-571-OD-0001
        mockMvc.perform(get("/api/v1/erp/inventory/vehicles?q=VIN-571-OD-0001").cookie(demoInvCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(DemoWorkspaceService.DEMO_BANNER))
                .andExpect(jsonPath("$.data.totalItems").value(0));
    }
}
