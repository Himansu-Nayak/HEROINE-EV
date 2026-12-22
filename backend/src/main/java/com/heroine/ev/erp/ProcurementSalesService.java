package com.heroine.ev.erp;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class ProcurementSalesService {

    private final JdbcTemplate jdbc;
    private final WarehouseInventoryService inventoryService;
    private final AccountingService accountingService;
    private final AuditService auditService;

    public ProcurementSalesService(
            JdbcTemplate jdbc,
            WarehouseInventoryService inventoryService,
            AccountingService accountingService,
            AuditService auditService
    ) {
        this.jdbc = jdbc;
        this.inventoryService = inventoryService;
        this.accountingService = accountingService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<ErpDtos.SupplierView> listSuppliers() {
        return jdbc.query(
                "SELECT id, code, name, contact_name, email, phone, gstin, payment_terms_days, status FROM suppliers ORDER BY name ASC",
                (rs, rowNum) -> new ErpDtos.SupplierView(
                        UUID.fromString(rs.getString("id")), rs.getString("code"), rs.getString("name"),
                        rs.getString("contact_name"), rs.getString("email"), rs.getString("phone"),
                        rs.getString("gstin"), rs.getInt("payment_terms_days"), rs.getString("status")
                )
        );
    }

    @Transactional
    public ErpDtos.SupplierView createSupplier(ErpDtos.CreateSupplierRequest req, UUID actorId) {
        String code = req.code().trim().toUpperCase(Locale.ROOT);
        Integer cnt = jdbc.queryForObject("SELECT COUNT(*) FROM suppliers WHERE code = ?", Integer.class, code);
        if (cnt != null && cnt > 0) {
            throw new ConflictException("Supplier code already exists: " + code);
        }
        UUID id = UUID.randomUUID();
        jdbc.update(
                "INSERT INTO suppliers (id, code, name, contact_name, email, phone, gstin, payment_terms_days, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?)",
                id, code, req.name().trim(), req.contactName(), req.email(), req.phone(), req.gstin(), req.paymentTermsDays(), Timestamp.from(Instant.now())
        );
        auditService.log(actorId, "SUPPLIER_CREATED", "SUPPLIER", code, req.name());
        return new ErpDtos.SupplierView(id, code, req.name().trim(), req.contactName(), req.email(), req.phone(), req.gstin(), req.paymentTermsDays(), "ACTIVE");
    }

    @Transactional(readOnly = true)
    public List<ErpDtos.PurchaseOrderView> listPurchaseOrders() {
        return jdbc.query(
                "SELECT p.id, p.po_number, s.name AS sup_name, w.code AS wh_code, p.status, p.total_paise, p.tax_paise, p.journal_entry_id " +
                        "FROM purchase_orders p JOIN suppliers s ON s.id = p.supplier_id JOIN warehouses w ON w.id = p.warehouse_id ORDER BY p.created_at DESC",
                (rs, rowNum) -> new ErpDtos.PurchaseOrderView(
                        UUID.fromString(rs.getString("id")), rs.getString("po_number"), rs.getString("sup_name"),
                        rs.getString("wh_code"), rs.getString("status"), rs.getLong("total_paise"),
                        rs.getLong("tax_paise"), rs.getString("journal_entry_id") != null ? UUID.fromString(rs.getString("journal_entry_id")) : null
                )
        );
    }

    @Transactional
    public ErpDtos.PurchaseOrderView createPurchaseOrder(ErpDtos.CreatePurchaseOrderRequest req, UUID actorId) {
        UUID supId = jdbc.queryForObject("SELECT id FROM suppliers WHERE code = ? AND status = 'ACTIVE'", UUID.class, req.supplierCode().trim().toUpperCase(Locale.ROOT));
        UUID whId = jdbc.queryForObject("SELECT id FROM warehouses WHERE code = ? AND active = TRUE", UUID.class, req.warehouseCode().trim().toUpperCase(Locale.ROOT));
        UUID poId = UUID.randomUUID();
        String poNumber = "PO-" + LocalDate.now().toString().replace("-", "") + "-" + poId.toString().substring(0, 6).toUpperCase(Locale.ROOT);
        Timestamp now = Timestamp.from(Instant.now());

        long subtotal = 0;
        long tax = 0;
        for (ErpDtos.PurchaseOrderItemInput item : req.items()) {
            long lineSub = Math.multiplyExact((long) item.quantity(), item.unitCostPaise());
            long lineTax = (lineSub * item.taxRateBps()) / 10000L;
            subtotal = Math.addExact(subtotal, lineSub);
            tax = Math.addExact(tax, lineTax);
        }
        long total = Math.addExact(subtotal, tax);

        jdbc.update(
                "INSERT INTO purchase_orders (id, po_number, supplier_id, warehouse_id, status, total_paise, tax_paise, created_by, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?, ?)",
                poId, poNumber, supId, whId, total, tax, actorId, now, now
        );

        for (ErpDtos.PurchaseOrderItemInput item : req.items()) {
            UUID skuId = jdbc.queryForObject("SELECT id FROM sku_catalog WHERE sku_code = ? AND active = TRUE", UUID.class, item.skuCode().trim().toUpperCase(Locale.ROOT));
            jdbc.update(
                    "INSERT INTO purchase_order_items (id, po_id, sku_id, quantity, received_qty, unit_cost_paise, tax_rate_bps) VALUES (?, ?, ?, ?, 0, ?, ?)",
                    UUID.randomUUID(), poId, skuId, item.quantity(), item.unitCostPaise(), item.taxRateBps()
            );
        }

        auditService.log(actorId, "PO_CREATED", "PO", poNumber, "totalPaise=" + total);
        return listPurchaseOrders().stream().filter(p -> p.id().equals(poId)).findFirst().orElseThrow();
    }

    @Transactional
    public ErpDtos.PurchaseOrderView approvePurchaseOrder(UUID poId, UUID actorId) {
        int updated = jdbc.update(
                "UPDATE purchase_orders SET status = 'APPROVED', approved_by = ?, updated_at = ? WHERE id = ? AND status = 'DRAFT'",
                actorId, Timestamp.from(Instant.now()), poId
        );
        if (updated == 0) {
            throw new ConflictException("Purchase order not found or not in DRAFT status");
        }
        auditService.log(actorId, "PO_APPROVED", "PO", poId.toString(), "Approved");
        return listPurchaseOrders().stream().filter(p -> p.id().equals(poId)).findFirst().orElseThrow();
    }

    @Transactional
    public ErpDtos.PurchaseOrderView receivePurchaseOrder(UUID poId, UUID actorId) {
        Map<String, Object> po = jdbc.queryForMap(
                "SELECT p.id, p.po_number, p.status, p.total_paise, w.code AS wh_code, s.name AS sup_name " +
                        "FROM purchase_orders p JOIN warehouses w ON w.id = p.warehouse_id JOIN suppliers s ON s.id = p.supplier_id WHERE p.id = ?",
                poId
        );
        if (!"APPROVED".equals(po.get("status"))) {
            throw new ConflictException("Only APPROVED purchase orders can be received");
        }
        String poNumber = (String) po.get("po_number");
        String whCode = (String) po.get("wh_code");
        long totalPaise = ((Number) po.get("total_paise")).longValue();

        List<Map<String, Object>> items = jdbc.queryForList(
                "SELECT i.id, s.sku_code, i.quantity FROM purchase_order_items i JOIN sku_catalog s ON s.id = i.sku_id WHERE i.po_id = ?",
                poId
        );
        for (Map<String, Object> item : items) {
            int qty = ((Number) item.get("quantity")).intValue();
            String skuCode = (String) item.get("sku_code");
            inventoryService.recordMovement(
                    new ErpDtos.StockMovementRequest(whCode, skuCode, "PURCHASE_RECEIPT", qty, 0, 0,
                            "Goods receipt for " + poNumber, "PURCHASE_ORDER", poId.toString()),
                    actorId
            );
            jdbc.update("UPDATE purchase_order_items SET received_qty = ? WHERE id = ?", qty, item.get("id"));
        }

        ErpDtos.JournalEntryView je = accountingService.postJournal(
                new ErpDtos.CreateJournalRequest(
                        LocalDate.now(),
                        "PURCHASE_RECEIPT",
                        poId.toString(),
                        poNumber,
                        "Inventory received from " + po.get("sup_name") + " (" + poNumber + ")",
                        List.of(
                                new ErpDtos.JournalLineInput("1200", totalPaise, 0, "INVENTORY_OPS", "Inventory inward " + poNumber),
                                new ErpDtos.JournalLineInput("2010", 0, totalPaise, "INVENTORY_OPS", "AP payable " + po.get("sup_name"))
                        )
                ),
                actorId
        );

        jdbc.update(
                "UPDATE purchase_orders SET status = 'RECEIVED', journal_entry_id = ?, updated_at = ? WHERE id = ?",
                je.id(), Timestamp.from(Instant.now()), poId
        );
        auditService.log(actorId, "PO_RECEIVED", "PO", poNumber, "Received goods & posted JE " + je.journalNumber());
        return listPurchaseOrders().stream().filter(p -> p.id().equals(poId)).findFirst().orElseThrow();
    }

    @Transactional(readOnly = true)
    public List<ErpDtos.InvoiceView> listInvoices() {
        return jdbc.query(
                "SELECT id, invoice_number, invoice_type, party_type, party_name, subtotal_paise, tax_paise, total_paise, paid_paise, status, due_date, journal_entry_id FROM erp_invoices ORDER BY created_at DESC",
                (rs, rowNum) -> new ErpDtos.InvoiceView(
                        UUID.fromString(rs.getString("id")), rs.getString("invoice_number"), rs.getString("invoice_type"),
                        rs.getString("party_type"), rs.getString("party_name"), rs.getLong("subtotal_paise"),
                        rs.getLong("tax_paise"), rs.getLong("total_paise"), rs.getLong("paid_paise"),
                        rs.getString("status"), rs.getDate("due_date").toLocalDate(),
                        rs.getString("journal_entry_id") != null ? UUID.fromString(rs.getString("journal_entry_id")) : null
                )
        );
    }

    @Transactional
    public ErpDtos.InvoiceView createInvoice(ErpDtos.CreateInvoiceRequest req, UUID actorId) {
        String type = req.invoiceType().trim().toUpperCase(Locale.ROOT);
        if (!"SALES".equals(type) && !"PURCHASE".equals(type)) {
            throw new BadRequestException("invoiceType must be SALES or PURCHASE");
        }
        long total = Math.addExact(req.subtotalPaise(), req.taxPaise());
        UUID invId = UUID.randomUUID();
        String invNo = ("SALES".equals(type) ? "INV-" : "BILL-") + LocalDate.now().toString().replace("-", "") + "-" + invId.toString().substring(0, 6).toUpperCase(Locale.ROOT);

        List<ErpDtos.JournalLineInput> lines = new ArrayList<>();
        if ("SALES".equals(type)) {
            String revAcc = (req.revenueOrExpenseAccountCode() == null || req.revenueOrExpenseAccountCode().isBlank())
                    ? "4010" : req.revenueOrExpenseAccountCode().trim();
            lines.add(new ErpDtos.JournalLineInput("1100", total, 0, "SALES_OPS", "AR " + req.partyName().trim()));
            lines.add(new ErpDtos.JournalLineInput(revAcc, 0, req.subtotalPaise(), "SALES_OPS", "Sales revenue " + invNo));
            if (req.taxPaise() > 0) {
                lines.add(new ErpDtos.JournalLineInput("2200", 0, req.taxPaise(), "SALES_OPS", "GST output " + invNo));
            }
        } else {
            String expAcc = (req.revenueOrExpenseAccountCode() == null || req.revenueOrExpenseAccountCode().isBlank())
                    ? "5150" : req.revenueOrExpenseAccountCode().trim();
            lines.add(new ErpDtos.JournalLineInput(expAcc, req.subtotalPaise(), 0, null, "Purchase " + invNo));
            if (req.taxPaise() > 0) {
                lines.add(new ErpDtos.JournalLineInput("2200", req.taxPaise(), 0, null, "GST input " + invNo));
            }
            lines.add(new ErpDtos.JournalLineInput("2010", 0, total, null, "AP " + req.partyName().trim()));
        }

        ErpDtos.JournalEntryView je = accountingService.postJournal(
                new ErpDtos.CreateJournalRequest(LocalDate.now(), type + "_INVOICE", invId.toString(), invNo, type + " invoice for " + req.partyName().trim(), lines),
                actorId
        );

        jdbc.update(
                "INSERT INTO erp_invoices (id, invoice_number, invoice_type, party_type, party_id, party_name, subtotal_paise, tax_paise, total_paise, paid_paise, status, due_date, journal_entry_id, created_by, created_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'POSTED', ?, ?, ?, ?)",
                invId, invNo, type, req.partyType().trim().toUpperCase(Locale.ROOT), req.partyId(), req.partyName().trim(),
                req.subtotalPaise(), req.taxPaise(), total, Date.valueOf(req.dueDate()), je.id(), actorId, Timestamp.from(Instant.now())
        );

        auditService.log(actorId, "INVOICE_POSTED", "INVOICE", invNo, "totalPaise=" + total);
        return listInvoices().stream().filter(i -> i.id().equals(invId)).findFirst().orElseThrow();
    }

    @Transactional
    public ErpDtos.InvoiceView recordInvoicePayment(UUID invoiceId, ErpDtos.InvoicePaymentRequest req, UUID actorId) {
        Map<String, Object> inv = jdbc.queryForMap(
                "SELECT id, invoice_number, invoice_type, party_name, total_paise, paid_paise, status FROM erp_invoices WHERE id = ? FOR UPDATE",
                invoiceId
        );
        String status = (String) inv.get("status");
        if ("VOID".equals(status) || "PAID".equals(status)) {
            throw new ConflictException("Invoice cannot accept payment in status " + status);
        }
        long total = ((Number) inv.get("total_paise")).longValue();
        long paid = ((Number) inv.get("paid_paise")).longValue();
        long remaining = total - paid;
        if (req.amountPaise() > remaining) {
            throw new BadRequestException("Payment exceeds remaining balance of " + remaining + " paise");
        }

        String payAcc = (req.paymentAccountCode() == null || req.paymentAccountCode().isBlank()) ? "1020" : req.paymentAccountCode().trim();
        String invType = (String) inv.get("invoice_type");
        String invNo = (String) inv.get("invoice_number");

        List<ErpDtos.JournalLineInput> lines = "SALES".equals(invType)
                ? List.of(
                        new ErpDtos.JournalLineInput(payAcc, req.amountPaise(), 0, null, "Customer receipt " + invNo),
                        new ErpDtos.JournalLineInput("1100", 0, req.amountPaise(), null, "AR settlement " + invNo)
                )
                : List.of(
                        new ErpDtos.JournalLineInput("2010", req.amountPaise(), 0, null, "AP settlement " + invNo),
                        new ErpDtos.JournalLineInput(payAcc, 0, req.amountPaise(), null, "Supplier payment " + invNo)
                );

        accountingService.postJournal(
                new ErpDtos.CreateJournalRequest(LocalDate.now(), "INVOICE_PAYMENT", invoiceId.toString(), invNo,
                        "Payment for " + invNo + " (" + inv.get("party_name") + ")", lines),
                actorId
        );

        long nextPaid = paid + req.amountPaise();
        String nextStatus = nextPaid == total ? "PAID" : "PART_PAID";
        jdbc.update("UPDATE erp_invoices SET paid_paise = ?, status = ? WHERE id = ?", nextPaid, nextStatus, invoiceId);
        auditService.log(actorId, "INVOICE_PAYMENT_RECORDED", "INVOICE", invNo, "paidPaise=" + req.amountPaise());
        return listInvoices().stream().filter(i -> i.id().equals(invoiceId)).findFirst().orElseThrow();
    }

    @Transactional(readOnly = true)
    public List<ErpDtos.DistributorView> listDistributors() {
        return jdbc.query(
                "SELECT id, code, name, territory_state, territory_districts, contact_email, phone, credit_limit_paise, active FROM distributors ORDER BY name ASC",
                (rs, rowNum) -> new ErpDtos.DistributorView(
                        UUID.fromString(rs.getString("id")), rs.getString("code"), rs.getString("name"),
                        rs.getString("territory_state"), rs.getString("territory_districts"),
                        rs.getString("contact_email"), rs.getString("phone"),
                        rs.getLong("credit_limit_paise"), rs.getBoolean("active")
                )
        );
    }

    @Transactional(readOnly = true)
    public ErpDtos.DistributorView getDistributorById(UUID distributorId) {
        return listDistributors().stream()
                .filter(d -> d.id().equals(distributorId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Distributor not found"));
    }

    @Transactional
    public ErpDtos.DistributorView createDistributor(ErpDtos.CreateDistributorRequest req, UUID actorId) {
        String code = req.code().trim().toUpperCase(Locale.ROOT);
        Integer cnt = jdbc.queryForObject("SELECT COUNT(*) FROM distributors WHERE code = ?", Integer.class, code);
        if (cnt != null && cnt > 0) {
            throw new ConflictException("Distributor code already exists: " + code);
        }
        UUID id = UUID.randomUUID();
        jdbc.update(
                "INSERT INTO distributors (id, code, name, territory_state, territory_districts, contact_email, phone, credit_limit_paise, active, created_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE, ?)",
                id, code, req.name().trim(), req.territoryState().trim(), req.territoryDistricts().trim(),
                req.contactEmail(), req.phone(), req.creditLimitPaise(), Timestamp.from(Instant.now())
        );
        auditService.log(actorId, "DISTRIBUTOR_CREATED", "DISTRIBUTOR", code, req.name());
        return new ErpDtos.DistributorView(id, code, req.name().trim(), req.territoryState().trim(), req.territoryDistricts().trim(), req.contactEmail(), req.phone(), req.creditLimitPaise(), true);
    }

    @Transactional(readOnly = true)
    public ErpDtos.ErpOverviewResponse getExecutiveOverview() {
        ErpDtos.ProfitLossReport pl = accountingService.getProfitAndLoss(null, null);
        ErpDtos.CashFlowReport cf = accountingService.getCashFlow();
        ErpDtos.InceptionSummaryView inc = inceptionCostServiceSummary();
        ErpDtos.AccountingReconciliationReport accRec = accountingService.reconcile();
        ErpDtos.InventoryReconciliationReport invRec = inventoryService.reconcile();

        long ar = zeroIfNull(jdbc.queryForObject(
                "SELECT COALESCE(SUM(total_paise - paid_paise), 0) FROM erp_invoices WHERE invoice_type = 'SALES' AND status IN ('POSTED','PART_PAID')", Long.class));
        long ap = zeroIfNull(jdbc.queryForObject(
                "SELECT COALESCE(SUM(total_paise - paid_paise), 0) FROM erp_invoices WHERE invoice_type = 'PURCHASE' AND status IN ('POSTED','PART_PAID')", Long.class));

        List<ErpDtos.StockBalanceView> stock = inventoryService.listBalances();
        long invVal = stock.stream().mapToLong(ErpDtos.StockBalanceView::valuationPaise).sum();
        int lowStock = (int) stock.stream().filter(ErpDtos.StockBalanceView::lowStock).count();

        return new ErpDtos.ErpOverviewResponse(
                pl.totalRevenuePaise(),
                pl.cogsPaise() + pl.operatingExpensesPaise(),
                pl.netProfitPaise(),
                cf.closingCashAndBankPaise(),
                ar, ap, invVal, lowStock,
                inc.totalRecordedExpenditurePaise(),
                inc.totalCapitalInjectedPaise(),
                accRec.allPassed(),
                invRec.balanced()
        );
    }

    private ErpDtos.InceptionSummaryView inceptionCostServiceSummary() {
        long totalExp = zeroIfNull(jdbc.queryForObject("SELECT COALESCE(SUM(amount_paise), 0) FROM inception_expenditures WHERE verification_status <> 'DISPUTED'", Long.class));
        long capInjected = zeroIfNull(jdbc.queryForObject("SELECT COALESCE(SUM(amount_paise), 0) FROM startup_capital_entries WHERE capital_type IN ('OWNER_CAPITAL','SHARE_CAPITAL','GRANT')", Long.class));
        return new ErpDtos.InceptionSummaryView(totalExp, 0, 0, 0, capInjected, 0, 0, 0);
    }

    private static long zeroIfNull(Long val) {
        return val == null ? 0L : val;
    }
}
