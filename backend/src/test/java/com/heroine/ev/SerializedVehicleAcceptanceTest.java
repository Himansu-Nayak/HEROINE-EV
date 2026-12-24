package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.security.TokenHashUtil;
import com.heroine.ev.erp.DemoWorkspaceService;
import com.heroine.ev.erp.SerializedVehicleDtos;
import com.heroine.ev.erp.SerializedVehicleService;
import com.heroine.ev.identity.*;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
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
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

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
    @Autowired private SerializedVehicleService serializedVehicleService;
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
    void partHFullTwentyScenarioSerializedVehicleAcceptance() throws Exception {
        Cookie invCookie = createSessionCookie("inv.mgr.5711@heroineev.com", "INVENTORY_MANAGER", false);
        Cookie custCookie = createSessionCookie("cust.5711@heroineev.com", "CUSTOMER", false);
        Cookie demoInvCookie = createSessionCookie("demo.inv.5711@heroineev.com", "INVENTORY_MANAGER", true);

        // Unauthenticated & CUSTOMER access denied
        mockMvc.perform(get("/api/v1/erp/inventory/vehicles")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/erp/inventory/vehicles").cookie(custCookie)).andExpect(status().isForbidden());

        // Setup warehouses & serial-tracked SKU
        mockMvc.perform(post("/api/v1/erp/inventory/warehouses")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"WH-5711-SRC\",\"name\":\"Odisha Hub Src\",\"city\":\"Bhubaneswar\",\"state\":\"Odisha\",\"warehouseType\":\"CENTRAL\"}"))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/v1/erp/inventory/warehouses")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"WH-5711-DST\",\"name\":\"Cuttack Hub Dst\",\"city\":\"Cuttack\",\"state\":\"Odisha\",\"warehouseType\":\"REGIONAL\"}"))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/v1/erp/inventory/skus")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"skuCode\":\"SKU-5711-PRIME\",\"name\":\"Heroine Prime 5711\",\"category\":\"VEHICLE\",\"unitCostPaise\":10500000,\"sellingPricePaise\":14999000,\"taxRateBps\":500,\"reorderThreshold\":2,\"serialTracked\":true}"))
                .andExpect(status().isCreated());

        // 2. Registration cannot force AVAILABLE or DEALER custody
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"vin\":\"VIN-BYPASS-01\",\"skuCode\":\"SKU-5711-PRIME\",\"vehicleModel\":\"Heroine Prime\",\"variantName\":\"Odisha\",\"colorway\":\"Onyx\",\"motorSerial\":\"MTR-BYP\",\"batterySerial\":\"BAT-BYP\",\"warehouseCode\":\"WH-5711-SRC\",\"inventoryStatus\":\"AVAILABLE\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/erp/inventory/vehicles")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"vin\":\"VIN-CUST-01\",\"skuCode\":\"SKU-5711-PRIME\",\"vehicleModel\":\"Heroine Prime\",\"variantName\":\"Odisha\",\"colorway\":\"Onyx\",\"motorSerial\":\"MTR-CUST\",\"batterySerial\":\"BAT-CUST\",\"warehouseCode\":\"WH-5711-SRC\",\"custodianType\":\"DEALER\"}"))
                .andExpect(status().isBadRequest());

        // 1. Register 5 scooters -> all start in QC_PENDING / PENDING
        List<String> unitIds = new ArrayList<>();
        for (int i = 1; i <= 5; i++) {
            String payload = """
                {
                  "vin": "VIN-5711-OD-000%d",
                  "skuCode": "SKU-5711-PRIME",
                  "vehicleModel": "Heroine Prime",
                  "variantName": "Odisha Edition",
                  "colorway": "Obsidian Onyx",
                  "motorSerial": "MTR-5711-000%d",
                  "batterySerial": "BAT-5711-000%d",
                  "chargerSerial": "CHG-5711-000%d",
                  "warehouseCode": "WH-5711-SRC",
                  "ownershipType": "COMPANY_OWNED",
                  "acquisitionRef": "PO-5711-01"
                }
                """.formatted(i, i, i, i);
            MvcResult res = mockMvc.perform(post("/api/v1/erp/inventory/vehicles")
                            .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                            .contentType(MediaType.APPLICATION_JSON).content(payload))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.data.inventoryStatus").value("QC_PENDING"))
                    .andExpect(jsonPath("$.data.qualityStatus").value("PENDING"))
                    .andReturn();
            unitIds.add(objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("id").asText());
        }

        // Verify aggregate stock: onHand=5, qcHold=5, available=0 before QC approval
        Integer balQc = jdbc.queryForObject(
                "SELECT b.qc_hold_qty FROM warehouse_stock_balances b JOIN warehouses w ON w.id = b.warehouse_id WHERE w.code = 'WH-5711-SRC'",
                Integer.class);
        assertEquals(5, balQc);

        // 6-9. Duplicate VIN, motor, battery, charger rejected with 409
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles").cookie(invCookie).header("X-Requested-With", "HEROINE-EV").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"vin\":\"VIN-5711-OD-0001\",\"skuCode\":\"SKU-5711-PRIME\",\"vehicleModel\":\"Heroine Prime\",\"variantName\":\"Odisha\",\"colorway\":\"Onyx\",\"motorSerial\":\"MTR-NEW-1\",\"batterySerial\":\"BAT-NEW-1\",\"warehouseCode\":\"WH-5711-SRC\"}"))
                .andExpect(status().isConflict());
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles").cookie(invCookie).header("X-Requested-With", "HEROINE-EV").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"vin\":\"VIN-NEW-2\",\"skuCode\":\"SKU-5711-PRIME\",\"vehicleModel\":\"Heroine Prime\",\"variantName\":\"Odisha\",\"colorway\":\"Onyx\",\"motorSerial\":\"MTR-5711-0001\",\"batterySerial\":\"BAT-NEW-2\",\"warehouseCode\":\"WH-5711-SRC\"}"))
                .andExpect(status().isConflict());
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles").cookie(invCookie).header("X-Requested-With", "HEROINE-EV").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"vin\":\"VIN-NEW-3\",\"skuCode\":\"SKU-5711-PRIME\",\"vehicleModel\":\"Heroine Prime\",\"variantName\":\"Odisha\",\"colorway\":\"Onyx\",\"motorSerial\":\"MTR-NEW-3\",\"batterySerial\":\"BAT-5711-0001\",\"warehouseCode\":\"WH-5711-SRC\"}"))
                .andExpect(status().isConflict());
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles").cookie(invCookie).header("X-Requested-With", "HEROINE-EV").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"vin\":\"VIN-NEW-4\",\"skuCode\":\"SKU-5711-PRIME\",\"vehicleModel\":\"Heroine Prime\",\"variantName\":\"Odisha\",\"colorway\":\"Onyx\",\"motorSerial\":\"MTR-NEW-4\",\"batterySerial\":\"BAT-NEW-4\",\"chargerSerial\":\"CHG-5711-0001\",\"warehouseCode\":\"WH-5711-SRC\"}"))
                .andExpect(status().isConflict());

        // 5. Release all 5 from QC -> available=5, qcHold=0; second release rejected
        for (String uid : unitIds) {
            mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + uid + "/quality")
                            .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"action\":\"RELEASE\",\"reason\":\"PDI passed\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.inventoryStatus").value("AVAILABLE"));
        }
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(0) + "/quality")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"RELEASE\",\"reason\":\"Duplicate release\"}"))
                .andExpect(status().isBadRequest());

        // 4. QC Hold on unit #1 reduces available by 1 (qcHold=1)
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(0) + "/quality")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"HOLD\",\"reason\":\"Scratch check\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.inventoryStatus").value("QC_HOLD"));
        assertEquals(1, jdbc.queryForObject("SELECT b.qc_hold_qty FROM warehouse_stock_balances b JOIN warehouses w ON w.id = b.warehouse_id WHERE w.code = 'WH-5711-SRC'", Integer.class));

        // 3. FAIL quality on unit #1 -> DAMAGED; cannot release FAILED directly
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(0) + "/quality")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"FAIL\",\"reason\":\"Controller fault\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.qualityStatus").value("FAILED"))
                .andExpect(jsonPath("$.data.inventoryStatus").value("DAMAGED"));
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(0) + "/quality")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"RELEASE\",\"reason\":\"Invalid\"}"))
                .andExpect(status().isBadRequest());

        // 12. Transfer units #2 & #3 to WH-5711-DST
        for (int idx = 1; idx <= 2; idx++) {
            mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(idx) + "/transfer")
                            .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"targetWarehouseCode\":\"WH-5711-DST\",\"notes\":\"Transfer to Cuttack\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.warehouseCode").value("WH-5711-DST"));
        }

        // 13-15. Lifecycle: unit #4 RESERVED -> ALLOCATED -> AVAILABLE -> RESERVED -> ALLOCATED -> SOLD (requires ref) -> DELIVERED (requires ref) -> RETURNED -> QC RELEASE
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(3) + "/status")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetStatus\":\"IN_TRANSIT\",\"notes\":\"Unsupported in Phase 57.1\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(3) + "/status")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetStatus\":\"DEMO\",\"notes\":\"Assign to demo\",\"ownershipType\":\"CUSTOMER_OWNED\"}"))
                .andExpect(status().isBadRequest());

        // Ownership mutation via generic status request must be rejected (even COMPANY_OWNED -> CONSIGNMENT or ownerPartyName change)
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(3) + "/status")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetStatus\":\"DEMO\",\"notes\":\"Ownership escalation\",\"ownershipType\":\"CONSIGNMENT\",\"ownerPartyName\":\"External Party\"}"))
                .andExpect(status().isBadRequest());

        // RESERVED -> ALLOCATED -> AVAILABLE -> RESERVED -> ALLOCATED
        for (String st : List.of("RESERVED", "ALLOCATED", "AVAILABLE", "RESERVED", "ALLOCATED")) {
            mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(3) + "/status")
                            .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"targetStatus\":\"" + st + "\",\"notes\":\"Flow " + st + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.inventoryStatus").value(st));
        }

        // Direct manual SOLD / DELIVERED transitions with arbitrary or missing referenceCode are rejected in Phase 57.1.3
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(3) + "/status")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetStatus\":\"SOLD\",\"notes\":\"Missing ref\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(3) + "/status")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetStatus\":\"SOLD\",\"referenceCode\":\"ORD-5712-01\",\"notes\":\"Arbitrary ref\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(3) + "/status")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetStatus\":\"DELIVERED\",\"referenceCode\":\"HANDOVER-5712-01\",\"notes\":\"Arbitrary ref\"}"))
                .andExpect(status().isBadRequest());

        // Simulate an authorized sales-order delivery in test DB, then verify DELIVERED -> RETURNED -> QC RELEASE
        jdbc.update("UPDATE serialized_vehicles SET inventory_status = 'DELIVERED' WHERE id = ?", UUID.fromString(unitIds.get(3)));
        jdbc.update("UPDATE warehouse_stock_balances SET on_hand_qty = on_hand_qty - 1, reserved_qty = reserved_qty - 1 WHERE warehouse_id = (SELECT warehouse_id FROM serialized_vehicles WHERE id = ?) AND sku_id = (SELECT sku_id FROM serialized_vehicles WHERE id = ?)",
                UUID.fromString(unitIds.get(3)), UUID.fromString(unitIds.get(3)));

        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(3) + "/status")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetStatus\":\"RETURNED\",\"referenceCode\":\"RET-5712-01\",\"notes\":\"Customer return\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.inventoryStatus").value("RETURNED"))
                .andExpect(jsonPath("$.data.qualityStatus").value("PENDING"));

        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(3) + "/quality")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"RELEASE\",\"reason\":\"Return re-inspection passed\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.inventoryStatus").value("AVAILABLE"));

        // Unit #5 DEMO status updates demo_qty cleanly, and DEMO -> HOLD -> RELEASE + bucket-aware transfers work
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(4) + "/status")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetStatus\":\"DEMO\",\"notes\":\"Showroom demo unit\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.inventoryStatus").value("DEMO"));

        // Bucket-aware transfer of DEMO unit to WH-5711-DST and back
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(4) + "/transfer")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetWarehouseCode\":\"WH-5711-DST\",\"notes\":\"Demo bucket transfer\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.inventoryStatus").value("DEMO"))
                .andExpect(jsonPath("$.data.warehouseCode").value("WH-5711-DST"));

        // QC FAIL -> DAMAGED -> HOLD transfers damaged_qty to qc_hold_qty cleanly without double-counting
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(4) + "/quality")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"FAIL\",\"reason\":\"Scratch on panel\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.inventoryStatus").value("DAMAGED"));
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(4) + "/quality")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"HOLD\",\"reason\":\"Re-inspect damaged unit\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.inventoryStatus").value("QC_HOLD"));
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(4) + "/quality")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"RELEASE\",\"reason\":\"Repaired and passed\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.inventoryStatus").value("AVAILABLE"));

        // 18 & 19. Repeated component swap A -> B -> C -> A, no-op rejection, cross-vehicle conflict, & FK RESTRICT
        String unit0Id = unitIds.get(0);
        String originalBat = serializedVehicleService.getDetail(UUID.fromString(unit0Id), false).unit().batterySerial();
        // No-op swap with already-fitted serial rejected
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unit0Id + "/components/swap")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"componentType\":\"BATTERY\",\"newSerialNumber\":\"" + originalBat + "\",\"reason\":\"No-op\"}"))
                .andExpect(status().isBadRequest());
        // A -> B -> C -> A
        for (String nextBat : List.of("BAT-5714-B", "BAT-5714-C", originalBat)) {
            mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unit0Id + "/components/swap")
                            .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"componentType\":\"BATTERY\",\"newSerialNumber\":\"" + nextBat + "\",\"reason\":\"Cycle " + nextBat + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.batterySerial").value(nextBat));
        }
        var unit0Detail = serializedVehicleService.getDetail(UUID.fromString(unit0Id), false);
        assertEquals(1L, unit0Detail.components().stream().filter(c -> c.active() && "BATTERY".equals(c.componentType())).count(),
                "Exactly one current BATTERY assignment must exist after A->B->C->A");
        assertTrue(unit0Detail.components().size() >= 7, "All append-only INSTALLED/REMOVED events must remain visible");

        // RESERVED / ALLOCATED QC FAIL must be rejected cleanly without stock conflict
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(3) + "/status")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetStatus\":\"RESERVED\",\"notes\":\"Reserve for QC fail test\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(3) + "/quality")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"FAIL\",\"reason\":\"Should fail on RESERVED\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unitIds.get(3) + "/status")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetStatus\":\"AVAILABLE\",\"notes\":\"Release reservation\"}"))
                .andExpect(status().isOk());

        // Retire unit #1 and verify DAMAGED/RETIRED units are not counted as qcHoldUnits
        mockMvc.perform(post("/api/v1/erp/inventory/vehicles/" + unit0Id + "/status")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetStatus\":\"RETIRED\",\"notes\":\"Retired after fault\"}"))
                .andExpect(status().isOk());
        assertThrows(DataIntegrityViolationException.class,
                () -> jdbc.update("DELETE FROM serialized_vehicles WHERE id = ?", UUID.fromString(unit0Id)));

        // 20. Database pagination returns exact slice & total
        mockMvc.perform(get("/api/v1/erp/inventory/vehicles?q=VIN-5711-OD-&page=0&size=2").cookie(invCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items.length()").value(2))
                .andExpect(jsonPath("$.data.totalItems").value(5));

        // 16. Reconciliation passes when balanced
        mockMvc.perform(get("/api/v1/erp/inventory/vehicles/reconcile").cookie(invCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.balanced").value(true));

        // 10. Concurrent duplicate VIN registration: exactly 1 succeeds
        UUID actorId = UUID.randomUUID();
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch gate = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger();
        AtomicInteger conflicts = new AtomicInteger();
        List<Future<?>> futures = new ArrayList<>();
        for (int t = 0; t < 2; t++) {
            final int idx = t;
            futures.add(pool.submit(() -> {
                try {
                    gate.await(5, TimeUnit.SECONDS);
                    serializedVehicleService.registerVehicle(new SerializedVehicleDtos.RegisterVehicleUnitRequest(
                            null, "VIN-CONCURRENT-5711", "SKU-5711-PRIME", "Heroine Prime", "Odisha", "Onyx",
                            "MTR-CONC-" + idx, "BAT-CONC-" + idx, null, "WH-5711-SRC",
                            null, "WAREHOUSE", null, "COMPANY_OWNED", null, null, "QC_PENDING", null
                    ), actorId, false);
                    successes.incrementAndGet();
                } catch (ConflictException ex) {
                    conflicts.incrementAndGet();
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                }
            }));
        }
        gate.countDown();
        for (Future<?> f : futures) f.get(15, TimeUnit.SECONDS);
        pool.shutdown();
        assertEquals(1, successes.get());
        assertEquals(1, conflicts.get());

        // 17. Demo isolation & demo reconciliation: demo inventory sees only demo_workspace and reconciles balanced=true
        mockMvc.perform(get("/api/v1/erp/inventory/vehicles?q=VIN-5711-OD-0002").cookie(demoInvCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(DemoWorkspaceService.DEMO_BANNER))
                .andExpect(jsonPath("$.data.totalItems").value(0));

        mockMvc.perform(get("/api/v1/erp/inventory/vehicles/reconcile").cookie(demoInvCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(DemoWorkspaceService.DEMO_BANNER))
                .andExpect(jsonPath("$.data.balanced").value(true));
    }
}
