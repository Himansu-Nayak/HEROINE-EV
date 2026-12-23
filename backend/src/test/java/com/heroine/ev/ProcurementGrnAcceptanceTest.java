package com.heroine.ev;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.SessionService;
import com.heroine.ev.erp.ProcurementGrnService;
import com.heroine.ev.erp.WarehouseInventoryService;
import com.heroine.ev.erp.ErpDtos;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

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
    @Autowired private JdbcTemplate jdbc;
    @Autowired private SessionService sessionService;
    @Autowired private WarehouseInventoryService warehouseInventoryService;
    @Autowired private ProcurementGrnService grnService;
    private final ObjectMapper mapper = new ObjectMapper();

    private Cookie issueSessionCookie(String email, String roleCode) {
        UUID userId = UUID.randomUUID();
        jdbc.update(
                "INSERT INTO users (id, email, normalized_email, password_hash, first_name, last_name, phone, email_verified, status, failed_login_attempts, created_at, updated_at) " +
                "VALUES (?, ?, ?, 'hash', 'Test', ?, '+919000000001', TRUE, 'ACTIVE', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
                userId, email, email, roleCode
        );
        UUID roleId = jdbc.queryForObject("SELECT id FROM roles WHERE code = ?", UUID.class, roleCode);
        jdbc.update("INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)", userId, roleId);
        String rawToken = sessionService.createSession(userId, "127.0.0.1", "JUnit");
        return new Cookie("HEROINE_SESSION", rawToken);
    }

    @Test
    void procurementPartialGrnQcThreeWayMatchAndRbacWorkEndToEnd() throws Exception {
        Cookie ownerCookie = issueSessionCookie("owner.p572@heroineev.com", "OWNER");
        Cookie invCookie = issueSessionCookie("inv.p572@heroineev.com", "INVENTORY_MANAGER");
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

        // 4. Over-invoicing 2 units when only 1 accepted -> QUANTITY_VARIANCE -> approve-post rejected
        String badInvRes = mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(ownerCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"poId\":\"" + poId + "\",\"invoiceNumber\":\"INV-572-BAD\",\"invoiceDate\":\"2026-12-23\",\"freightPaise\":0,\"discountPaise\":0,\"idempotencyKey\":\"idem-inv-bad\",\"lines\":[{\"poLineId\":\"" + poLineId + "\",\"invoicedQty\":2,\"unitCostPaise\":10000000,\"taxRateBps\":500}]}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.matchStatus").value("QUANTITY_VARIANCE"))
                .andReturn().getResponse().getContentAsString();
        String badInvId = mapper.readTree(badInvRes).path("data").path("id").asText();

        mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices/" + badInvId + "/approve-post")
                        .cookie(ownerCookie).header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isBadRequest());

        // 5. Valid invoice for 1 accepted unit -> MATCHED -> approve-post -> POSTED & GRNI cleared
        String goodInvRes = mockMvc.perform(post("/api/v1/erp/procurement/supplier-invoices")
                        .cookie(ownerCookie).header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"poId\":\"" + poId + "\",\"invoiceNumber\":\"INV-572-OK\",\"invoiceDate\":\"2026-12-23\",\"freightPaise\":0,\"discountPaise\":0,\"idempotencyKey\":\"idem-inv-ok\",\"lines\":[{\"poLineId\":\"" + poLineId + "\",\"invoicedQty\":1,\"unitCostPaise\":10000000,\"taxRateBps\":500}]}"))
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

        // Reconciliation balanced
        assertTrue(grnService.getReconciliation().balanced());
    }
}
