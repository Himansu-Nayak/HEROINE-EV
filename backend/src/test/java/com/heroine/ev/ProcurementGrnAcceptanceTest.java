package com.heroine.ev;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.TokenHashUtil;
import com.heroine.ev.erp.ErpDtos;
import com.heroine.ev.erp.ProcurementGrnDtos;
import com.heroine.ev.erp.ProcurementGrnService;
import com.heroine.ev.erp.ProcurementSalesService;
import com.heroine.ev.erp.WarehouseInventoryService;
import com.heroine.ev.identity.*;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ProcurementGrnAcceptanceTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private AuthSessionRepository sessionRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private WarehouseInventoryService warehouseInventoryService;
    @Autowired private ProcurementSalesService procurementSalesService;
    @Autowired private ProcurementGrnService grnService;
    private final ObjectMapper mapper = new ObjectMapper();

    private Cookie issueSessionCookie(String email, String roleCode, boolean demo) {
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
    void procurementPartialGrnQcThreeWayMatchAndRbacWorkEndToEnd() throws Exception {
        Cookie ownerCookie = issueSessionCookie("owner.p572@heroineev.com", "OWNER", false);
        Cookie invCookie = issueSessionCookie("inv.p572@heroineev.com", "INVENTORY_MANAGER", false);
        Cookie demoFin = issueSessionCookie("demo.fin.p572@heroineev.com", "FINANCE_ACCOUNTANT", true);
        Cookie demoAdmin = issueSessionCookie("demo.adm.p572@heroineev.com", "ADMIN", true);
        Cookie demoInv = issueSessionCookie("demo.inv.p572@heroineev.com", "INVENTORY_MANAGER", true);
        UUID actorId = UUID.randomUUID();

        warehouseInventoryService.createWarehouse(
                new ErpDtos.CreateWarehouseRequest("WH-572-MAIN", "Odisha Central", "Bhubaneswar", "Odisha", "CENTRAL"), actorId);
        warehouseInventoryService.createSku(
                new ErpDtos.CreateSkuRequest("SKU-572-SCOOT", "Heroine Prime 57.2", "VEHICLE", 10000000L, 14999000L, 500, 2, true), actorId);

        // 1. Register Supplier & Draft PO for 3 units
        mockMvc.perform(post("/api/v1/erp/operations/suppliers")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"SUP-572-A\",\"name\":\"Example Supplier A\",\"paymentTermsDays\":30}"))
                .andExpect(status().isCreated());

        String poRes = mockMvc.perform(post("/api/v1/erp/operations/purchase-orders")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"supplierCode\":\"SUP-572-A\",\"warehouseCode\":\"WH-572-MAIN\",\"items\":[{\"skuCode\":\"SKU-572-SCOOT\",\"quantity\":3,\"unitCostPaise\":10000000,\"taxRateBps\":500}]}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String poId = mapper.readTree(poRes).path("data").path("id").asText();

        // INVENTORY_MANAGER cannot approve PO or post supplier invoices
        mockMvc.perform(post("/api/v1/erp/operations/purchase-orders/" + poId + "/approve")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/erp/operations/purchase-orders/" + poId + "/approve")
                        .cookie(ownerCookie).header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("APPROVED"));

        // Blind legacy receive endpoint must be rejected
        mockMvc.perform(post("/api/v1/erp/operations/purchase-orders/" + poId + "/receive")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isBadRequest());

        String poDetailRes = mockMvc.perform(get("/api/v1/erp/procurement/purchase-orders/" + poId).cookie(invCookie))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String poLineId = mapper.readTree(poDetailRes).path("data").path("lines").get(0).path("id").asText();

        // 2. Partial GRN for 2 of 3 units with serialized VINs + idempotency retry
        String grnBody = """
                {
                  "challanNumber": "CH-572-001",
                  "idempotencyKey": "idem-grn-572-1",
                  "lines": [{
                    "poLineId": "%s",
                    "receivedQty": 2,
                    "serializedUnits": [
                      {"vin": "VIN-572-01", "motorSerial": "MTR-572-01", "batterySerial": "BAT-572-01"},
                      {"vin": "VIN-572-02", "motorSerial": "MTR-572-02", "batterySerial": "BAT-572-02"}
                    ]
                  }]
                }
                """.formatted(poLineId);

        String grnRes = mockMvc.perform(post("/api/v1/erp/procurement/purchase-orders/" + poId + "/grns")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON).content(grnBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("QC_IN_PROGRESS"))
                .andReturn().getResponse().getContentAsString();
        JsonNode grnData = mapper.readTree(grnRes).path("data");
        String grnId = grnData.path("id").asText();
        String grnLineId = grnData.path("lines").get(0).path("id").asText();
        String insp1 = grnData.path("inspections").get(0).path("id").asText();
        String insp2 = grnData.path("inspections").get(1).path("id").asText();

        // Retry with same idempotencyKey returns existing GRN without duplicating stock
        mockMvc.perform(post("/api/v1/erp/procurement/purchase-orders/" + poId + "/grns")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON).content(grnBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.id").value(grnId));

        // 3. QC PASS on unit 1, QC FAIL on unit 2
        mockMvc.perform(post("/api/v1/erp/procurement/grns/" + grnId + "/qc")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"inspectionId\":\"" + insp1 + "\",\"decision\":\"PASS\",\"remarks\":\"Body & serials OK\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/erp/procurement/grns/" + grnId + "/qc")
                        .cookie(invCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"inspectionId\":\"" + insp2 + "\",\"decision\":\"FAIL\",\"defectCode\":\"SCRATCH\",\"remarks\":\"Damaged fairing\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("PARTIALLY_ACCEPTED"));

        // 4. Omitting GRN line allocation is rejected; over-invoicing 2 units when only 1 accepted -> QUANTITY_VARIANCE -> approve-post rejected
        mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(ownerCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"poId\":\"" + poId + "\",\"invoiceNumber\":\"INV-572-NOGRN\",\"invoiceDate\":\"2026-12-23\",\"freightPaise\":0,\"discountPaise\":0,\"idempotencyKey\":\"idem-inv-nogrn\",\"lines\":[{\"poLineId\":\"" + poLineId + "\",\"invoicedQty\":1,\"unitCostPaise\":10000000,\"taxRateBps\":500}]}"))
                .andExpect(status().isBadRequest());

        String badInvRes = mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(ownerCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"poId\":\"" + poId + "\",\"invoiceNumber\":\"INV-572-BAD\",\"invoiceDate\":\"2026-12-23\",\"freightPaise\":0,\"discountPaise\":0,\"idempotencyKey\":\"idem-inv-bad\",\"lines\":[{\"poLineId\":\"" + poLineId + "\",\"grnLineId\":\"" + grnLineId + "\",\"invoicedQty\":2,\"unitCostPaise\":10000000,\"taxRateBps\":500}]}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.matchStatus").value("QUANTITY_VARIANCE"))
                .andReturn().getResponse().getContentAsString();
        String badInvId = mapper.readTree(badInvRes).path("data").path("id").asText();

        mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices/" + badInvId + "/approve-post")
                        .cookie(ownerCookie).header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isBadRequest());

        // Nonzero freight is BLOCKED from posting to GRNI
        String freightInvRes = mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(ownerCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"poId\":\"" + poId + "\",\"invoiceNumber\":\"INV-572-FRT\",\"invoiceDate\":\"2026-12-23\",\"freightPaise\":50000,\"discountPaise\":0,\"idempotencyKey\":\"idem-inv-frt\",\"lines\":[{\"poLineId\":\"" + poLineId + "\",\"grnLineId\":\"" + grnLineId + "\",\"invoicedQty\":1,\"unitCostPaise\":10000000,\"taxRateBps\":500}]}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.matchStatus").value("BLOCKED"))
                .andReturn().getResponse().getContentAsString();
        String freightInvId = mapper.readTree(freightInvRes).path("data").path("id").asText();
        mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices/" + freightInvId + "/approve-post")
                        .cookie(ownerCookie).header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isBadRequest());

        // 5. Valid invoice for 1 accepted unit -> MATCHED -> approve-post -> POSTED & GRNI cleared
        String goodInvRes = mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(ownerCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"poId\":\"" + poId + "\",\"invoiceNumber\":\"INV-572-OK\",\"invoiceDate\":\"2026-12-23\",\"freightPaise\":0,\"discountPaise\":0,\"idempotencyKey\":\"idem-inv-ok\",\"lines\":[{\"poLineId\":\"" + poLineId + "\",\"grnLineId\":\"" + grnLineId + "\",\"invoicedQty\":1,\"unitCostPaise\":10000000,\"taxRateBps\":500}]}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.matchStatus").value("MATCHED"))
                .andReturn().getResponse().getContentAsString();
        String goodInvId = mapper.readTree(goodInvRes).path("data").path("id").asText();

        mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices/" + goodInvId + "/approve-post")
                        .cookie(ownerCookie).header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.matchStatus").value("POSTED"));

        // Duplicate posting rejected
        mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices/" + goodInvId + "/approve-post")
                        .cookie(ownerCookie).header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isConflict());

        // 6. P0 Demo isolation: FINANCE_ACCOUNTANT, ADMIN, INVENTORY_MANAGER demo accounts receive 403 on all production procurement endpoints
        for (Cookie dc : new Cookie[]{demoFin, demoAdmin, demoInv}) {
            mockMvc.perform(get("/api/v1/erp/procurement/purchase-orders/" + poId).cookie(dc)).andExpect(status().isForbidden());
            mockMvc.perform(get("/api/v1/erp/procurement/grns").cookie(dc)).andExpect(status().isForbidden());
            mockMvc.perform(get("/api/v1/erp/procurement/grns/" + grnId).cookie(dc)).andExpect(status().isForbidden());
            mockMvc.perform(get("/api/v1/erp/procurement/supplier-invoices").cookie(dc)).andExpect(status().isForbidden());
            mockMvc.perform(get("/api/v1/erp/procurement/reconciliation").cookie(dc)).andExpect(status().isForbidden());
            mockMvc.perform(post("/api/v1/erp/procurement/purchase-orders/" + poId + "/grns").cookie(dc).header("X-Requested-With", "HEROINE-EV").contentType(MediaType.APPLICATION_JSON).content(grnBody)).andExpect(status().isForbidden());
            mockMvc.perform(post("/api/v1/erp/procurement/grns/" + grnId + "/qc").cookie(dc).header("X-Requested-With", "HEROINE-EV").contentType(MediaType.APPLICATION_JSON).content("{\"inspectionId\":\"" + insp1 + "\",\"decision\":\"PASS\",\"remarks\":\"Demo\"}")).andExpect(status().isForbidden());
            mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices").cookie(dc).header("X-Requested-With", "HEROINE-EV").contentType(MediaType.APPLICATION_JSON).content("{\"poId\":\"" + poId + "\",\"invoiceNumber\":\"INV-DEMO\",\"invoiceDate\":\"2026-12-23\",\"freightPaise\":0,\"discountPaise\":0,\"idempotencyKey\":\"idem-demo\",\"lines\":[{\"poLineId\":\"" + poLineId + "\",\"grnLineId\":\"" + grnLineId + "\",\"invoicedQty\":1,\"unitCostPaise\":10000000,\"taxRateBps\":500}]}")).andExpect(status().isForbidden());
            mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices/" + goodInvId + "/approve-post").cookie(dc).header("X-Requested-With", "HEROINE-EV")).andExpect(status().isForbidden());
        }

        // Reconciliation balanced
        assertTrue(grnService.getReconciliation().balanced());
    }

    @Test
    void phase5723CanonicalFingerprintsAndSafeTaxArithmetic() throws Exception {
        Cookie adminCookie = issueSessionCookie("phase5723-admin@heroine-ev.local", "ADMIN", false);
        UUID actorId = UUID.randomUUID();
        warehouseInventoryService.createWarehouse(
                new ErpDtos.CreateWarehouseRequest("WH-5723-TEST", "Phase 57.2.3 Hub", "Puri", "Odisha", "REGIONAL"), actorId);
        warehouseInventoryService.createSku(
                new ErpDtos.CreateSkuRequest("SKU-5723-VEH", "Heroine 57.2.3 EV", "VEHICLE", 10000000L, 12500000L, 500, 2, true), actorId);
        warehouseInventoryService.createSku(
                new ErpDtos.CreateSkuRequest("SKU-5723-MAX", "Heroine 57.2.3 MaxTax", "BATTERY", 1000L, 2000L, 10000, 2, false), actorId);
        warehouseInventoryService.createSku(
                new ErpDtos.CreateSkuRequest("SKU-5723-BIG", "Heroine 57.2.3 BigTax", "BATTERY", 2_000_000_000_000L, 2_500_000_000_000L, 500, 2, false), actorId);
        warehouseInventoryService.createSku(
                new ErpDtos.CreateSkuRequest("SKU-5723-OVF", "Heroine 57.2.3 Overflow", "BATTERY", 1000L, 2000L, 500, 2, false), actorId);
        procurementSalesService.createSupplier(
                new ErpDtos.CreateSupplierRequest("SUP-5723", "Odisha 57.2.3 Motors", "Asha", "asha5723@example.com", "+919000005723", "21AAAAA5723A1Z5", 30), actorId);

        var po = procurementSalesService.createPurchaseOrder(
                new ErpDtos.CreatePurchaseOrderRequest("SUP-5723", "WH-5723-TEST",
                        List.of(
                                new ErpDtos.PurchaseOrderItemInput("SKU-5723-VEH", 2, 10000000L, 500),
                                new ErpDtos.PurchaseOrderItemInput("SKU-5723-MAX", 2, 1000L, 10000),
                                new ErpDtos.PurchaseOrderItemInput("SKU-5723-BIG", 100_000, 2_000_000_000_000L, 500),
                                new ErpDtos.PurchaseOrderItemInput("SKU-5723-OVF", 2, 1000L, 500)
                        )), actorId);
        procurementSalesService.approvePurchaseOrder(po.id(), actorId);
        var detail = grnService.getPurchaseOrderDetail(po.id());
        UUID vehLineId = detail.lines().stream().filter(l -> l.skuCode().equals("SKU-5723-VEH")).findFirst().orElseThrow().id();
        UUID maxLineId = detail.lines().stream().filter(l -> l.skuCode().equals("SKU-5723-MAX")).findFirst().orElseThrow().id();
        UUID bigLineId = detail.lines().stream().filter(l -> l.skuCode().equals("SKU-5723-BIG")).findFirst().orElseThrow().id();
        UUID ovfLineId = detail.lines().stream().filter(l -> l.skuCode().equals("SKU-5723-OVF")).findFirst().orElseThrow().id();

        // 1. Canonical GRN fingerprint checks
        var baseGrnReq = new ProcurementGrnDtos.CreateGrnRequest(
                "CH-5723-1", "SHIP-5723-A", "WH-5723-TEST", "idem-5723-grn-1", "Initial note",
                List.of(new ProcurementGrnDtos.GrnLineInput(vehLineId, 1,
                        List.of(new ProcurementGrnDtos.SerializedUnitReceiptInput(
                                "VIN5723A", "MOT5723A", "BAT5723A", "CHG5723A",
                                "Heroine One", "Pro", "Cyan", "Bay-1")))));
        String grn1Resp = mockMvc.perform(post("/api/v1/erp/procurement/purchase-orders/" + po.id() + "/grns")
                        .cookie(adminCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(baseGrnReq)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String grn1Id = mapper.readTree(grn1Resp).get("data").get("id").asText();

        // Exact retry returns the same record
        mockMvc.perform(post("/api/v1/erp/procurement/purchase-orders/" + po.id() + "/grns")
                        .cookie(adminCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(baseGrnReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.id").value(grn1Id));

        // Changed notes, shipmentRef, chargerSerial, vehicleModel, variantName -> 409 Conflict
        List<ProcurementGrnDtos.CreateGrnRequest> mutatedGrnReqs = List.of(
                new ProcurementGrnDtos.CreateGrnRequest("CH-5723-1", "SHIP-5723-A", "WH-5723-TEST", "idem-5723-grn-1", "Changed note", baseGrnReq.lines()),
                new ProcurementGrnDtos.CreateGrnRequest("CH-5723-1", "SHIP-5723-B", "WH-5723-TEST", "idem-5723-grn-1", "Initial note", baseGrnReq.lines()),
                new ProcurementGrnDtos.CreateGrnRequest("CH-5723-1", "SHIP-5723-A", "WH-5723-TEST", "idem-5723-grn-1", "Initial note",
                        List.of(new ProcurementGrnDtos.GrnLineInput(vehLineId, 1,
                                List.of(new ProcurementGrnDtos.SerializedUnitReceiptInput("VIN5723A", "MOT5723A", "BAT5723A", "CHG-CHANGED", "Heroine One", "Pro", "Cyan", "Bay-1"))))),
                new ProcurementGrnDtos.CreateGrnRequest("CH-5723-1", "SHIP-5723-A", "WH-5723-TEST", "idem-5723-grn-1", "Initial note",
                        List.of(new ProcurementGrnDtos.GrnLineInput(vehLineId, 1,
                                List.of(new ProcurementGrnDtos.SerializedUnitReceiptInput("VIN5723A", "MOT5723A", "BAT5723A", "CHG5723A", "Heroine Two", "Pro", "Cyan", "Bay-1"))))),
                new ProcurementGrnDtos.CreateGrnRequest("CH-5723-1", "SHIP-5723-A", "WH-5723-TEST", "idem-5723-grn-1", "Initial note",
                        List.of(new ProcurementGrnDtos.GrnLineInput(vehLineId, 1,
                                List.of(new ProcurementGrnDtos.SerializedUnitReceiptInput("VIN5723A", "MOT5723A", "BAT5723A", "CHG5723A", "Heroine One", "Ultra", "Cyan", "Bay-1")))))
        );
        for (var mutated : mutatedGrnReqs) {
            mockMvc.perform(post("/api/v1/erp/procurement/purchase-orders/" + po.id() + "/grns")
                            .cookie(adminCookie).header("X-Requested-With", "HEROINE-EV")
                            .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(mutated)))
                    .andExpect(status().isConflict());
        }

        // Receive second vehicle + MAX + BIG + OVF lines and QC PASS them
        var grn2 = grnService.createGrn(po.id(), new ProcurementGrnDtos.CreateGrnRequest(
                "CH-5723-2", "SHIP-5723-2", "WH-5723-TEST", "idem-5723-grn-2", null,
                List.of(
                        new ProcurementGrnDtos.GrnLineInput(vehLineId, 1, List.of(new ProcurementGrnDtos.SerializedUnitReceiptInput("VIN5723B", "MOT5723B", "BAT5723B", "CHG5723B", "Heroine One", "Pro", "Cyan", "Bay-2"))),
                        new ProcurementGrnDtos.GrnLineInput(maxLineId, 2, List.of()),
                        new ProcurementGrnDtos.GrnLineInput(bigLineId, 100_000, List.of()),
                        new ProcurementGrnDtos.GrnLineInput(ovfLineId, 2, List.of())
                )), actorId);
        var grn1View = grnService.getGrn(UUID.fromString(grn1Id));
        grnService.inspectGrnItem(grn1View.id(), new ProcurementGrnDtos.SubmitQcInspectionRequest(grn1View.inspections().getFirst().id(), "PASS", null, "Pass veh 1", null), actorId);
        for (var insp : grn2.inspections()) {
            grnService.inspectGrnItem(grn2.id(), new ProcurementGrnDtos.SubmitQcInspectionRequest(insp.id(), "PASS", null, "Pass 5723", null), actorId);
        }
        UUID vehGrnLine1 = grn1View.lines().getFirst().id();
        UUID vehGrnLine2 = grn2.lines().stream().filter(l -> l.poLineId().equals(vehLineId)).findFirst().orElseThrow().id();
        UUID maxGrnLine = grn2.lines().stream().filter(l -> l.poLineId().equals(maxLineId)).findFirst().orElseThrow().id();
        UUID bigGrnLine = grn2.lines().stream().filter(l -> l.poLineId().equals(bigLineId)).findFirst().orElseThrow().id();
        UUID ovfGrnLine = grn2.lines().stream().filter(l -> l.poLineId().equals(ovfLineId)).findFirst().orElseThrow().id();

        // 2. Canonical Invoice fingerprint checks (including empty grnAllocations + different fallback grnLineId)
        var invFallbackReq1 = new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "SINV-5723-FB", java.time.LocalDate.now(), 0L, 0L, "idem-5723-fb",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(vehLineId, vehGrnLine1, 1, 10000000L, 500, List.of())));
        String invFbResp = mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(adminCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(invFallbackReq1)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String invFbId = mapper.readTree(invFbResp).get("data").get("id").asText();

        // Exact retry returns same invoice
        mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(adminCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(invFallbackReq1)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.id").value(invFbId));

        // Empty grnAllocations with different fallback grnLineId, changed qty, changed price, changed allocation -> 409
        List<ProcurementGrnDtos.RegisterSupplierInvoiceRequest> mutatedInvReqs = List.of(
                new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(po.id(), "SINV-5723-FB", java.time.LocalDate.now(), 0L, 0L, "idem-5723-fb",
                        List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(vehLineId, vehGrnLine2, 1, 10000000L, 500, List.of()))),
                new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(po.id(), "SINV-5723-FB", java.time.LocalDate.now(), 0L, 0L, "idem-5723-fb",
                        List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(vehLineId, vehGrnLine1, 2, 10000000L, 500, List.of(new ProcurementGrnDtos.GrnAllocationInput(vehGrnLine1, 1), new ProcurementGrnDtos.GrnAllocationInput(vehGrnLine2, 1))))),
                new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(po.id(), "SINV-5723-FB", java.time.LocalDate.now(), 0L, 0L, "idem-5723-fb",
                        List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(vehLineId, vehGrnLine1, 1, 10000001L, 500, List.of())))
        );
        for (var mutated : mutatedInvReqs) {
            mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                            .cookie(adminCookie).header("X-Requested-With", "HEROINE-EV")
                            .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(mutated)))
                    .andExpect(status().isConflict());
        }

        // 3. Safe BigInteger tax & arithmetic checks
        // 3a. Max valid tax rate 10000 bps (100%) succeeds and posts balanced journal
        var maxTaxReq = new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "SINV-5723-MAX", java.time.LocalDate.now(), 0L, 0L, "idem-5723-max",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(maxLineId, maxGrnLine, 2, 1000L, 10000)));
        String maxInvJson = mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(adminCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(maxTaxReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.taxPaise").value(2000L))
                .andExpect(jsonPath("$.data.totalPaise").value(4000L))
                .andReturn().getResponse().getContentAsString();
        String maxInvId = mapper.readTree(maxInvJson).get("data").get("id").asText();
        mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices/" + maxInvId + "/approve-post")
                        .cookie(adminCookie).header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.matchStatus").value("POSTED"));

        // 3b. Tax rate > 10000 bps -> 400 BadRequest
        var overTaxReq = new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "SINV-5723-OVTAX", java.time.LocalDate.now(), 0L, 0L, "idem-5723-ovtax",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(maxLineId, maxGrnLine, 1, 1000L, 10001)));
        mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(adminCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(overTaxReq)))
                .andExpect(status().isBadRequest());

        // 3c. Large qty * unitCost where lineSub * taxRateBps > Long.MAX_VALUE (2e17 * 500 = 1e20 > 9.22e18) succeeds via BigInteger
        var bigTaxReq = new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "SINV-5723-BIG", java.time.LocalDate.now(), 0L, 0L, "idem-5723-big",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(bigLineId, bigGrnLine, 100_000, 2_000_000_000_000L, 500)));
        mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(adminCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(bigTaxReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.subtotalPaise").value(200_000_000_000_000_000L))
                .andExpect(jsonPath("$.data.taxPaise").value(10_000_000_000_000_000L))
                .andExpect(jsonPath("$.data.totalPaise").value(210_000_000_000_000_000L));

        // 3d. Product overflow (2 * Long.MAX_VALUE) -> 400 BadRequest
        var prodOverflowReq = new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "SINV-5723-PRODOVF", java.time.LocalDate.now(), 0L, 0L, "idem-5723-prodovf",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(ovfLineId, ovfGrnLine, 2, Long.MAX_VALUE, 500)));
        mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(adminCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(prodOverflowReq)))
                .andExpect(status().isBadRequest());

        // 3e. Total overflow (1 * Long.MAX_VALUE + 5% tax > Long.MAX_VALUE) -> 400 BadRequest
        var totalOverflowReq = new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "SINV-5723-TOTOVF", java.time.LocalDate.now(), 0L, 0L, "idem-5723-totovf",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(ovfLineId, ovfGrnLine, 1, Long.MAX_VALUE, 500)));
        mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(adminCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(totalOverflowReq)))
                .andExpect(status().isBadRequest());

        // 3f. Negative resulting total -> 400 BadRequest
        var negTotalReq = new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "SINV-5723-NEG", java.time.LocalDate.now(), 0L, 50000L, "idem-5723-neg",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(maxLineId, maxGrnLine, 1, 1000L, 10000)));
        mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(adminCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(negTotalReq)))
                .andExpect(status().isBadRequest());

        assertTrue(grnService.getReconciliation().balanced());
    }
}
