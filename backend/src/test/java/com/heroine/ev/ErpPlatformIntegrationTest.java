package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.erp.*;
import com.heroine.ev.identity.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import jakarta.servlet.http.Cookie;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ErpPlatformIntegrationTest {

    @Autowired private AccountingService accountingService;
    @Autowired private InceptionCostService inceptionCostService;
    @Autowired private WarehouseInventoryService inventoryService;
    @Autowired private SerializedVehicleService serializedVehicleService;
    @Autowired private ProcurementSalesService opsService;
    @Autowired private ProcurementGrnService grnService;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private AuthSessionRepository sessionRepository;

    @Test
    void doubleEntryAccountingInceptionCapitalAndReconciliationWorkEndToEnd() {
        UUID ownerId = UUID.randomUUID();

        // 1. Unbalanced journal is rejected
        assertThrows(BadRequestException.class, () -> accountingService.postJournal(
                new ErpDtos.CreateJournalRequest(
                        LocalDate.of(2026, 12, 1), "MANUAL", null, "BAD-1", "Unbalanced",
                        List.of(
                                new ErpDtos.JournalLineInput("5100", 100_000, 0, "WEB_INFRA", "Hosting"),
                                new ErpDtos.JournalLineInput("1020", 0, 50_000, "WEB_INFRA", "Bank")
                        )),
                ownerId));

        // 2. Startup capital injection (Owner Capital) must NOT count as revenue
        ErpDtos.CapitalEntryView cap = inceptionCostService.recordCapital(
                new ErpDtos.CreateCapitalRequest(LocalDate.of(2026, 12, 1), "OWNER_CAPITAL", "Founder Seed", 10_000_000L, "Initial equity", true),
                ownerId);
        assertNotNull(cap.journalEntryId());

        // 3. Inception expenditure with duplicate prevention
        ErpDtos.CreateInceptionExpenseRequest expReq = new ErpDtos.CreateInceptionExpenseRequest(
                LocalDate.of(2026, 12, 2), "Hostinger", "VPS Annual Plan", "HOSTING",
                "WEB_INFRA", 120_000L, "Founder Card", "INV-HOST-001", "VERIFIED_EVIDENCE", true, "5100");
        ErpDtos.InceptionExpenseView exp = inceptionCostService.recordExpenditure(expReq, ownerId);
        assertEquals("VERIFIED_EVIDENCE", exp.verificationStatus());
        assertThrows(ConflictException.class, () -> inceptionCostService.recordExpenditure(expReq, ownerId));

        // 4. Reversal creates contra-journal
        ErpDtos.JournalEntryView rev = accountingService.reverseJournal(exp.journalEntryId(), "Test reversal", ownerId);
        assertEquals("POSTED", rev.status());

        // 5. P&L revenue does not include Owner Capital; Trial Balance & Balance Sheet balance
        ErpDtos.ProfitLossReport pl = accountingService.getProfitAndLoss(null, null);
        assertEquals(0L, pl.totalRevenuePaise());

        ErpDtos.AccountingReconciliationReport rec = accountingService.reconcile();
        assertTrue(rec.allPassed(), "Accounting reconciliation must pass");

        // 6. Period close blocks posting; Owner reopen restores posting
        accountingService.closePeriod("FY2026-27", ownerId);
        assertThrows(BadRequestException.class, () -> accountingService.postJournal(
                new ErpDtos.CreateJournalRequest(
                        LocalDate.of(2026, 12, 5), "MANUAL", null, "CLOSED-1", "Should fail",
                        List.of(
                                new ErpDtos.JournalLineInput("5150", 1000, 0, null, "Dr"),
                                new ErpDtos.JournalLineInput("1020", 0, 1000, null, "Cr")
                        )),
                ownerId));
        accountingService.reopenPeriod("FY2026-27", ownerId);
    }

    @Test
    void concurrentFinalUnitAllocationProcurementAndInventoryReconciliationWork() throws Exception {
        UUID actorId = UUID.randomUUID();

        inventoryService.createWarehouse(new ErpDtos.CreateWarehouseRequest("WH-OD-CUTTACK", "Cuttack Hub", "Cuttack", "Odisha", "REGIONAL"), actorId);
        inventoryService.createSku(new ErpDtos.CreateSkuRequest("SKU-CONC-01", "Pulse S Concurrent Test", "VEHICLE", 10_000_000L, 12_500_000L, 500, 1, true), actorId);

        // Opening stock of 1 unit
        inventoryService.recordMovement(new ErpDtos.StockMovementRequest(
                "WH-OD-CENTRAL", "SKU-CONC-01", "OPENING", 1, 0, 0, "Initial 1 unit", null, null), actorId);

        // 2 threads race to sell the final unit
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch go = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger(0);
        AtomicInteger conflicts = new AtomicInteger(0);

        Callable<Void> task = () -> {
            ready.countDown();
            go.await(5, TimeUnit.SECONDS);
            try {
                inventoryService.recordMovement(new ErpDtos.StockMovementRequest(
                        "WH-OD-CENTRAL", "SKU-CONC-01", "SALE_ALLOCATION", -1, 0, 0, "Sale race", "ORDER", UUID.randomUUID().toString()), actorId);
                successes.incrementAndGet();
            } catch (ConflictException ex) {
                conflicts.incrementAndGet();
            }
            return null;
        };

        Future<Void> f1 = pool.submit(task);
        Future<Void> f2 = pool.submit(task);
        assertTrue(ready.await(5, TimeUnit.SECONDS));
        go.countDown();
        f1.get(10, TimeUnit.SECONDS);
        f2.get(10, TimeUnit.SECONDS);
        pool.shutdown();

        assertEquals(1, successes.get(), "Exactly 1 thread must win the final unit");
        assertEquals(1, conflicts.get(), "Exactly 1 thread must be rejected with ConflictException");

        // Supplier -> PO -> Approve -> Receive -> Sales Invoice -> Payment
        opsService.createSupplier(new ErpDtos.CreateSupplierRequest("SUP-OD-01", "Odisha Battery Corp", "Kiran", "sup@odisha.local", "9999988888", "21AAAAA0000A1Z5", 30), actorId);
        ErpDtos.PurchaseOrderView po = opsService.createPurchaseOrder(new ErpDtos.CreatePurchaseOrderRequest(
                "SUP-OD-01", "WH-OD-CENTRAL",
                List.of(new ErpDtos.PurchaseOrderItemInput("SKU-CONC-01", 3, 10_000_000L, 500))), actorId);
        opsService.approvePurchaseOrder(po.id(), actorId);
        UUID poLineId = grnService.getPurchaseOrderDetail(po.id()).lines().getFirst().id();
        ProcurementGrnDtos.GrnView grn = grnService.createGrn(po.id(), new ProcurementGrnDtos.CreateGrnRequest(
                "CH-OD-01", null, "WH-OD-CENTRAL", "idem-erp-int-grn-1", "Goods receipt",
                List.of(new ProcurementGrnDtos.GrnLineInput(poLineId, 3, List.of(
                        new ProcurementGrnDtos.SerializedUnitReceiptInput("VIN-ERP-INT-1", "MTR-ERP-INT-1", "BAT-ERP-INT-1", null, null, null, null, null),
                        new ProcurementGrnDtos.SerializedUnitReceiptInput("VIN-ERP-INT-2", "MTR-ERP-INT-2", "BAT-ERP-INT-2", null, null, null, null, null),
                        new ProcurementGrnDtos.SerializedUnitReceiptInput("VIN-ERP-INT-3", "MTR-ERP-INT-3", "BAT-ERP-INT-3", null, null, null, null, null)
                )))), actorId);
        for (var insp : grn.inspections()) {
            grnService.inspectGrnItem(grn.id(), new ProcurementGrnDtos.SubmitQcInspectionRequest(
                    insp.id(), "PASS", null, "QC Passed", null), actorId);
        }
        ProcurementGrnDtos.SupplierInvoiceView sinv = grnService.registerSupplierInvoice(
                new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                        po.id(), "SINV-OD-01", LocalDate.now(), 0L, 0L, "idem-erp-int-sinv-1",
                        List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(poLineId, grn.lines().getFirst().id(), 3, 10_000_000L, 500))),
                actorId);
        ProcurementGrnDtos.SupplierInvoiceView posted = grnService.approveAndPostSupplierInvoice(sinv.id(), actorId);
        assertEquals("POSTED", posted.matchStatus());
        assertNotNull(posted.journalEntryId());

        // Transfer 1 unit from WH-OD-CENTRAL to WH-OD-CUTTACK via serializedVehicleService so serialized & aggregate stay balanced
        serializedVehicleService.transferVehicle(
                grn.inspections().getFirst().vehicleUnitId(),
                new SerializedVehicleDtos.TransferVehicleRequest("WH-OD-CUTTACK", null, "WAREHOUSE", null, null, "Rebalance"),
                actorId,
                false
        );

        // Sales invoice & payment
        ErpDtos.InvoiceView inv = opsService.createInvoice(new ErpDtos.CreateInvoiceRequest(
                "SALES", "CUSTOMER", null, "Subham Panda", 12_000_000L, 600_000L, LocalDate.now().plusDays(7), "4010"), actorId);
        ErpDtos.InvoiceView paidInv = opsService.recordInvoicePayment(inv.id(), new ErpDtos.InvoicePaymentRequest(12_600_000L, "1020"), actorId);
        assertEquals("PAID", paidInv.status());

        assertTrue(inventoryService.reconcile().balanced(), "Inventory reconciliation must pass");
        assertTrue(accountingService.reconcile().allPassed(), "Accounting reconciliation must pass after PO + Sales + Payment");
    }

    @Test
    void rbacEnforcesRoleSeparationAcrossAccountingInventoryAndOwnerEndpoints() throws Exception {
        Cookie custCookie = createSessionCookieForRole("erp.cust@heroine-ev.local", "CUSTOMER");
        Cookie invCookie = createSessionCookieForRole("erp.inv@heroine-ev.local", "INVENTORY_MANAGER");
        Cookie finCookie = createSessionCookieForRole("erp.fin@heroine-ev.local", "FINANCE_ACCOUNTANT");

        // Customer denied ERP overview & accounting
        mockMvc.perform(get("/api/v1/erp/overview").cookie(custCookie)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/erp/accounting/accounts").cookie(custCookie)).andExpect(status().isForbidden());

        // Inventory Manager denied posting accounting journals, allowed to list warehouses
        String validJournalBody = objectMapper.writeValueAsString(new ErpDtos.CreateJournalRequest(
                LocalDate.of(2026, 12, 1), "MANUAL", null, "RBAC-1", "RBAC test",
                List.of(
                        new ErpDtos.JournalLineInput("5150", 1000, 0, null, "Dr"),
                        new ErpDtos.JournalLineInput("1020", 0, 1000, null, "Cr")
                )));
        mockMvc.perform(post("/api/v1/erp/accounting/journals")
                        .cookie(invCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJournalBody))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/erp/inventory/warehouses").cookie(invCookie)).andExpect(status().isOk());

        // Finance Accountant allowed to read trial balance, denied warehouse stock mutations
        String validMoveBody = objectMapper.writeValueAsString(new ErpDtos.StockMovementRequest(
                "WH-OD-CENTRAL", "SKU-CONC-01", "ADJUSTMENT", 1, 0, 0, "RBAC test", null, null));
        mockMvc.perform(get("/api/v1/erp/accounting/trial-balance").cookie(finCookie)).andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/erp/inventory/movements")
                        .cookie(finCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validMoveBody))
                .andExpect(status().isForbidden());
    }

    private Cookie createSessionCookieForRole(String email, String roleCode) {
        User u = userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            User nu = new User();
            nu.setEmail(email);
            nu.setNormalizedEmail(email.toLowerCase(Locale.ROOT));
            nu.setPasswordHash("TestHashNotUsed123!");
            nu.setFirstName("Test");
            nu.setLastName(roleCode);
            nu.setEmailVerified(true);
            nu.setStatus("ACTIVE");
            Role r = roleRepository.findByCode(roleCode).orElseThrow();
            nu.getRoles().add(r);
            return userRepository.save(nu);
        });
        String raw = "erp-test-" + UUID.randomUUID();
        AuthSession s = new AuthSession();
        s.setUser(u);
        s.setTokenHash(com.heroine.ev.common.security.TokenHashUtil.sha256Hex(raw));
        s.setExpiresAt(java.time.Instant.now().plusSeconds(3600));
        s.setLastUsedAt(java.time.Instant.now());
        sessionRepository.save(s);
        return new Cookie("HEROINE_SESSION", raw);
    }
}
