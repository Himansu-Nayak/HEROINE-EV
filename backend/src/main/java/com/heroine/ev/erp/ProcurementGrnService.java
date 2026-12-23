package com.heroine.ev.erp;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class ProcurementGrnService {

    private final JdbcTemplate jdbc;
    private final SerializedVehicleService serializedVehicleService;
    private final AccountingService accountingService;
    private final AuditService auditService;

    public ProcurementGrnService(
            JdbcTemplate jdbc,
            SerializedVehicleService serializedVehicleService,
            AccountingService accountingService,
            AuditService auditService
    ) {
        this.jdbc = jdbc;
        this.serializedVehicleService = serializedVehicleService;
        this.accountingService = accountingService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public ProcurementGrnDtos.PurchaseOrderDetailView getPurchaseOrderDetail(UUID poId) {
        ErpDtos.PurchaseOrderView order = jdbc.query(
                "SELECT p.id, p.po_number, s.name AS sup_name, w.code AS wh_code, p.status, p.total_paise, p.tax_paise, p.journal_entry_id " +
                "FROM purchase_orders p JOIN suppliers s ON s.id = p.supplier_id JOIN warehouses w ON w.id = p.warehouse_id WHERE p.id = ?",
                (rs, i) -> new ErpDtos.PurchaseOrderView(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("po_number"),
                        rs.getString("sup_name"),
                        rs.getString("wh_code"),
                        rs.getString("status"),
                        rs.getLong("total_paise"),
                        rs.getLong("tax_paise"),
                        rs.getString("journal_entry_id") != null ? UUID.fromString(rs.getString("journal_entry_id")) : null
                ),
                poId
        ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Purchase order not found: " + poId));

        List<ProcurementGrnDtos.PurchaseOrderLineView> lines = jdbc.query(
                "SELECT i.*, s.sku_code, s.name AS sku_name, s.serial_tracked " +
                "FROM purchase_order_items i JOIN sku_catalog s ON s.id = i.sku_id WHERE i.po_id = ? ORDER BY s.sku_code ASC",
                (rs, i) -> {
                    int ordered = rs.getInt("quantity");
                    int received = rs.getInt("received_qty");
                    return new ProcurementGrnDtos.PurchaseOrderLineView(
                            UUID.fromString(rs.getString("id")),
                            UUID.fromString(rs.getString("po_id")),
                            UUID.fromString(rs.getString("sku_id")),
                            rs.getString("sku_code"),
                            rs.getString("sku_name"),
                            rs.getBoolean("serial_tracked"),
                            ordered,
                            received,
                            rs.getInt("accepted_qty"),
                            rs.getInt("qc_hold_qty"),
                            rs.getInt("rejected_qty"),
                            rs.getInt("invoiced_qty"),
                            Math.max(0, ordered - received),
                            rs.getInt("replacement_due_qty"),
                            rs.getLong("unit_cost_paise"),
                            rs.getInt("tax_rate_bps")
                    );
                },
                poId
        );

        List<UUID> grnIds = jdbc.queryForList(
                "SELECT id FROM goods_receipt_notes WHERE po_id = ? ORDER BY created_at DESC",
                UUID.class, poId
        );
        List<ProcurementGrnDtos.GrnView> grns = grnIds.stream().map(this::getGrn).toList();

        List<UUID> invIds = jdbc.queryForList(
                "SELECT id FROM supplier_invoices WHERE po_id = ? ORDER BY created_at DESC",
                UUID.class, poId
        );
        List<ProcurementGrnDtos.SupplierInvoiceView> invoices = invIds.stream().map(this::getSupplierInvoice).toList();

        return new ProcurementGrnDtos.PurchaseOrderDetailView(order, lines, grns, invoices);
    }

    @Transactional(readOnly = true)
    public List<ProcurementGrnDtos.GrnView> listGrns() {
        List<UUID> ids = jdbc.queryForList("SELECT id FROM goods_receipt_notes ORDER BY created_at DESC", UUID.class);
        return ids.stream().map(this::getGrn).toList();
    }

    @Transactional(readOnly = true)
    public ProcurementGrnDtos.GrnView getGrn(UUID grnId) {
        ProcurementGrnDtos.GrnView base = jdbc.query(
                "SELECT g.*, p.po_number, s.name AS sup_name, w.code AS wh_code " +
                "FROM goods_receipt_notes g " +
                "JOIN purchase_orders p ON p.id = g.po_id " +
                "JOIN suppliers s ON s.id = g.supplier_id " +
                "JOIN warehouses w ON w.id = g.warehouse_id WHERE g.id = ?",
                (rs, i) -> new ProcurementGrnDtos.GrnView(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("grn_number"),
                        UUID.fromString(rs.getString("po_id")),
                        rs.getString("po_number"),
                        UUID.fromString(rs.getString("supplier_id")),
                        rs.getString("sup_name"),
                        UUID.fromString(rs.getString("warehouse_id")),
                        rs.getString("wh_code"),
                        rs.getString("challan_number"),
                        rs.getString("shipment_ref"),
                        rs.getString("status"),
                        rs.getString("notes"),
                        UUID.fromString(rs.getString("received_by")),
                        rs.getTimestamp("received_at").toInstant(),
                        List.of(),
                        List.of()
                ),
                grnId
        ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("GRN not found: " + grnId));

        List<ProcurementGrnDtos.GrnLineView> lines = jdbc.query(
                "SELECT l.*, s.sku_code, s.name AS sku_name, s.serial_tracked " +
                "FROM grn_lines l JOIN sku_catalog s ON s.id = l.sku_id WHERE l.grn_id = ? ORDER BY s.sku_code ASC",
                (rs, i) -> new ProcurementGrnDtos.GrnLineView(
                        UUID.fromString(rs.getString("id")),
                        UUID.fromString(rs.getString("grn_id")),
                        UUID.fromString(rs.getString("po_line_id")),
                        UUID.fromString(rs.getString("sku_id")),
                        rs.getString("sku_code"),
                        rs.getString("sku_name"),
                        rs.getBoolean("serial_tracked"),
                        rs.getInt("received_qty"),
                        rs.getInt("accepted_qty"),
                        rs.getInt("qc_hold_qty"),
                        rs.getInt("rejected_qty"),
                        rs.getLong("unit_cost_paise"),
                        rs.getInt("tax_rate_bps")
                ),
                grnId
        );

        List<ProcurementGrnDtos.GrnQcInspectionView> inspections = jdbc.query(
                "SELECT q.*, v.vin, s.sku_code FROM grn_qc_inspections q " +
                "LEFT JOIN serialized_vehicles v ON v.id = q.vehicle_unit_id " +
                "JOIN sku_catalog s ON s.id = q.sku_id WHERE q.grn_id = ? ORDER BY q.created_at ASC",
                (rs, i) -> new ProcurementGrnDtos.GrnQcInspectionView(
                        UUID.fromString(rs.getString("id")),
                        UUID.fromString(rs.getString("grn_id")),
                        UUID.fromString(rs.getString("grn_line_id")),
                        rs.getString("vehicle_unit_id") == null ? null : UUID.fromString(rs.getString("vehicle_unit_id")),
                        rs.getString("vin"),
                        UUID.fromString(rs.getString("sku_id")),
                        rs.getString("sku_code"),
                        rs.getString("decision"),
                        rs.getString("defect_code"),
                        rs.getString("remarks"),
                        rs.getString("checklist_json"),
                        rs.getString("inspected_by") == null ? null : UUID.fromString(rs.getString("inspected_by")),
                        rs.getTimestamp("inspected_at") == null ? null : rs.getTimestamp("inspected_at").toInstant(),
                        rs.getString("released_by") == null ? null : UUID.fromString(rs.getString("released_by")),
                        rs.getTimestamp("released_at") == null ? null : rs.getTimestamp("released_at").toInstant()
                ),
                grnId
        );

        return new ProcurementGrnDtos.GrnView(
                base.id(), base.grnNumber(), base.poId(), base.poNumber(), base.supplierId(), base.supplierName(),
                base.warehouseId(), base.warehouseCode(), base.challanNumber(), base.shipmentRef(), base.status(),
                base.notes(), base.receivedBy(), base.receivedAt(), lines, inspections
        );
    }

    @Transactional
    public ProcurementGrnDtos.GrnView createGrn(UUID poId, ProcurementGrnDtos.CreateGrnRequest req, UUID actorId) {
        String idempotencyKey = req.idempotencyKey().trim();
        Optional<UUID> existingByKey = jdbc.query(
                "SELECT id FROM goods_receipt_notes WHERE idempotency_key = ?",
                (rs, i) -> UUID.fromString(rs.getString("id")),
                idempotencyKey
        ).stream().findFirst();
        if (existingByKey.isPresent()) {
            return getGrn(existingByKey.get());
        }

        Map<String, Object> po = jdbc.queryForList(
                "SELECT p.id, p.po_number, p.supplier_id, p.warehouse_id, p.status, s.name AS sup_name " +
                "FROM purchase_orders p JOIN suppliers s ON s.id = p.supplier_id WHERE p.id = ? FOR UPDATE",
                poId
        ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Purchase order not found: " + poId));

        String poStatus = String.valueOf(po.get("status"));
        if (!Set.of("APPROVED", "PARTIALLY_RECEIVED").contains(poStatus)) {
            throw new ConflictException("Purchase order in status " + poStatus + " cannot accept new goods receipts");
        }

        UUID supplierId = UUID.fromString(String.valueOf(po.get("supplier_id")));
        String supName = String.valueOf(po.get("sup_name"));
        UUID poWhId = UUID.fromString(String.valueOf(po.get("warehouse_id")));

        UUID whId = poWhId;
        String whCode;
        if (req.warehouseCode() != null && !req.warehouseCode().isBlank()) {
            String reqWh = req.warehouseCode().trim().toUpperCase(Locale.ROOT);
            whId = jdbc.query(
                    "SELECT id FROM warehouses WHERE UPPER(code) = ? AND active = TRUE",
                    (rs, i) -> UUID.fromString(rs.getString("id")),
                    reqWh
            ).stream().findFirst().orElseThrow(() -> new BadRequestException("Active receiving warehouse not found: " + reqWh));
            whCode = reqWh;
        } else {
            whCode = jdbc.queryForObject("SELECT code FROM warehouses WHERE id = ?", String.class, whId);
        }

        String challan = req.challanNumber().trim().toUpperCase(Locale.ROOT);
        Integer dupChallan = jdbc.queryForObject(
                "SELECT COUNT(*) FROM goods_receipt_notes WHERE supplier_id = ? AND UPPER(challan_number) = ?",
                Integer.class, supplierId, challan
        );
        if (dupChallan != null && dupChallan > 0) {
            throw new ConflictException("Duplicate supplier challan already processed: " + challan);
        }

        UUID grnId = UUID.randomUUID();
        String grnNumber = "GRN-" + LocalDate.now().toString().replace("-", "") + "-" + grnId.toString().substring(0, 6).toUpperCase(Locale.ROOT);
        Timestamp now = Timestamp.from(Instant.now());

        try {
            jdbc.update(
                    "INSERT INTO goods_receipt_notes (id, grn_number, po_id, supplier_id, warehouse_id, challan_number, shipment_ref, " +
                    "idempotency_key, status, notes, received_by, received_at, created_at, updated_at) " +
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'QC_IN_PROGRESS', ?, ?, ?, ?, ?)",
                    grnId, grnNumber, poId, supplierId, whId, challan, req.shipmentRef(), idempotencyKey,
                    req.notes(), actorId, now, now, now
            );
        } catch (DataIntegrityViolationException ex) {
            Optional<UUID> raced = jdbc.query(
                    "SELECT id FROM goods_receipt_notes WHERE idempotency_key = ?",
                    (rs, i) -> UUID.fromString(rs.getString("id")),
                    idempotencyKey
            ).stream().findFirst();
            if (raced.isPresent()) {
                return getGrn(raced.get());
            }
            throw new ConflictException("Duplicate GRN challan or idempotency conflict");
        }

        for (ProcurementGrnDtos.GrnLineInput lineReq : req.lines()) {
            Map<String, Object> poLine = jdbc.queryForList(
                    "SELECT i.id, i.po_id, i.sku_id, i.quantity, i.received_qty, i.unit_cost_paise, i.tax_rate_bps, " +
                    "s.sku_code, s.name AS sku_name, s.serial_tracked " +
                    "FROM purchase_order_items i JOIN sku_catalog s ON s.id = i.sku_id WHERE i.id = ? FOR UPDATE",
                    lineReq.poLineId()
            ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("PO line not found: " + lineReq.poLineId()));

            if (!UUID.fromString(String.valueOf(poLine.get("po_id"))).equals(poId)) {
                throw new BadRequestException("PO line does not belong to purchase order " + poId);
            }

            int ordered = ((Number) poLine.get("quantity")).intValue();
            int alreadyReceived = ((Number) poLine.get("received_qty")).intValue();
            int remaining = ordered - alreadyReceived;
            int rxQty = lineReq.receivedQty();
            if (rxQty > remaining) {
                throw new BadRequestException("Receipt quantity (" + rxQty + ") exceeds remaining receivable quantity (" + remaining + ") for SKU " + poLine.get("sku_code"));
            }

            UUID skuId = UUID.fromString(String.valueOf(poLine.get("sku_id")));
            String skuCode = String.valueOf(poLine.get("sku_code"));
            String skuName = String.valueOf(poLine.get("sku_name"));
            boolean serialTracked = Boolean.TRUE.equals(poLine.get("serial_tracked"));
            long unitCostPaise = ((Number) poLine.get("unit_cost_paise")).longValue();
            int taxRateBps = ((Number) poLine.get("tax_rate_bps")).intValue();

            UUID grnLineId = UUID.randomUUID();
            jdbc.update(
                    "INSERT INTO grn_lines (id, grn_id, po_line_id, sku_id, received_qty, accepted_qty, qc_hold_qty, rejected_qty, unit_cost_paise, tax_rate_bps) " +
                    "VALUES (?, ?, ?, ?, ?, 0, ?, 0, ?, ?)",
                    grnLineId, grnId, lineReq.poLineId(), skuId, rxQty, rxQty, unitCostPaise, taxRateBps
            );

            jdbc.update(
                    "UPDATE purchase_order_items SET received_qty = received_qty + ?, qc_hold_qty = qc_hold_qty + ? WHERE id = ?",
                    rxQty, rxQty, lineReq.poLineId()
            );

            if (serialTracked) {
                List<ProcurementGrnDtos.SerializedUnitReceiptInput> units = lineReq.serializedUnits();
                if (units == null || units.size() != rxQty) {
                    throw new BadRequestException("Serialized SKU " + skuCode + " requires exactly " + rxQty + " VIN/serial unit entries");
                }
                for (ProcurementGrnDtos.SerializedUnitReceiptInput u : units) {
                    String model = (u.vehicleModel() != null && !u.vehicleModel().isBlank()) ? u.vehicleModel().trim() : skuName;
                    String variant = (u.variantName() != null && !u.variantName().isBlank()) ? u.variantName().trim() : "Standard";
                    String colorway = (u.colorway() != null && !u.colorway().isBlank()) ? u.colorway().trim() : "Odisha Edition";

                    SerializedVehicleDtos.VehicleUnitView createdUnit = serializedVehicleService.registerVehicle(
                            new SerializedVehicleDtos.RegisterVehicleUnitRequest(
                                    null, u.vin(), skuCode, model, variant, colorway,
                                    u.motorSerial(), u.batterySerial(), u.chargerSerial(),
                                    whCode, u.locationLabel(), "WAREHOUSE", null,
                                    "COMPANY_OWNED", supName, "PENDING", "QC_PENDING", grnNumber
                            ),
                            actorId, false
                    );

                    jdbc.update(
                            "UPDATE serialized_vehicles SET po_id = ?, po_line_id = ?, grn_id = ?, grn_line_id = ?, supplier_id = ? WHERE id = ?",
                            poId, lineReq.poLineId(), grnId, grnLineId, supplierId, createdUnit.id()
                    );

                    jdbc.update(
                            "INSERT INTO grn_qc_inspections (id, grn_id, grn_line_id, vehicle_unit_id, sku_id, decision, created_at) " +
                            "VALUES (?, ?, ?, ?, ?, 'PENDING', ?)",
                            UUID.randomUUID(), grnId, grnLineId, createdUnit.id(), skuId, now
                    );
                }
            } else {
                addNonSerializedQcHoldStock(whId, skuId, rxQty, grnNumber, actorId, now);
                jdbc.update(
                        "INSERT INTO grn_qc_inspections (id, grn_id, grn_line_id, vehicle_unit_id, sku_id, decision, created_at) " +
                        "VALUES (?, ?, ?, NULL, ?, 'PENDING', ?)",
                        UUID.randomUUID(), grnId, grnLineId, skuId, now
                );
            }
        }

        Integer remainingTotal = jdbc.queryForObject(
                "SELECT COALESCE(SUM(quantity - received_qty), 0) FROM purchase_order_items WHERE po_id = ?",
                Integer.class, poId
        );
        String nextPoStatus = (remainingTotal != null && remainingTotal == 0) ? "RECEIVED" : "PARTIALLY_RECEIVED";
        jdbc.update("UPDATE purchase_orders SET status = ?, updated_at = ? WHERE id = ?", nextPoStatus, now, poId);

        auditService.log(actorId, "GRN_CREATED", "GRN", grnNumber, "PO=" + po.get("po_number") + " challan=" + challan);
        return getGrn(grnId);
    }

    @Transactional
    public ProcurementGrnDtos.GrnView inspectGrnItem(UUID grnId, ProcurementGrnDtos.SubmitQcInspectionRequest req, UUID actorId) {
        Map<String, Object> grn = jdbc.queryForList(
                "SELECT g.id, g.grn_number, g.po_id, g.warehouse_id, g.supplier_id, s.name AS sup_name " +
                "FROM goods_receipt_notes g JOIN suppliers s ON s.id = g.supplier_id WHERE g.id = ? FOR UPDATE",
                grnId
        ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("GRN not found: " + grnId));

        Map<String, Object> insp = jdbc.queryForList(
                "SELECT * FROM grn_qc_inspections WHERE id = ? AND grn_id = ? FOR UPDATE",
                req.inspectionId(), grnId
        ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("QC inspection not found: " + req.inspectionId()));

        String currentDecision = String.valueOf(insp.get("decision"));
        String nextDecision = req.decision().trim().toUpperCase(Locale.ROOT);
        if (!Set.of("PASS", "HOLD", "FAIL").contains(nextDecision)) {
            throw new BadRequestException("QC decision must be PASS, HOLD, or FAIL");
        }
        if (Set.of("PASS", "FAIL").contains(currentDecision)) {
            throw new ConflictException("QC inspection already finalized as " + currentDecision);
        }
        if ("HOLD".equals(currentDecision) && "HOLD".equals(nextDecision)) {
            throw new BadRequestException("Inspection is already in HOLD state");
        }

        UUID grnLineId = UUID.fromString(String.valueOf(insp.get("grn_line_id")));
        Map<String, Object> grnLine = jdbc.queryForList(
                "SELECT l.*, s.serial_tracked, s.sku_code FROM grn_lines l JOIN sku_catalog s ON s.id = l.sku_id WHERE l.id = ? FOR UPDATE",
                grnLineId
        ).stream().findFirst().orElseThrow();

        UUID poLineId = UUID.fromString(String.valueOf(grnLine.get("po_line_id")));
        jdbc.queryForMap("SELECT id FROM purchase_order_items WHERE id = ? FOR UPDATE", poLineId);

        boolean serialTracked = Boolean.TRUE.equals(grnLine.get("serial_tracked"));
        int unitQty = serialTracked ? 1 : ((Number) grnLine.get("received_qty")).intValue();
        long unitCostPaise = ((Number) grnLine.get("unit_cost_paise")).longValue();
        int taxRateBps = ((Number) grnLine.get("tax_rate_bps")).intValue();
        UUID whId = UUID.fromString(String.valueOf(grn.get("warehouse_id")));
        UUID skuId = UUID.fromString(String.valueOf(grnLine.get("sku_id")));
        String grnNumber = String.valueOf(grn.get("grn_number"));
        Timestamp now = Timestamp.from(Instant.now());

        int dAccepted = 0, dQcHold = 0, dRejected = 0;

        if ("PASS".equals(nextDecision)) {
            dAccepted = unitQty;
            dQcHold = -unitQty;
            if (serialTracked) {
                UUID unitId = UUID.fromString(String.valueOf(insp.get("vehicle_unit_id")));
                serializedVehicleService.applyQualityAction(
                        unitId, new SerializedVehicleDtos.QualityActionRequest("RELEASE", req.remarks().trim(), null), actorId, false
                );
            } else {
                releaseNonSerializedQcHold(whId, skuId, unitQty, grnNumber, actorId, now);
            }

            long lineSub = Math.multiplyExact((long) unitQty, unitCostPaise);
            long lineTax = (lineSub * taxRateBps) / 10000L;
            long acceptedValue = Math.addExact(lineSub, lineTax);
            if (acceptedValue > 0) {
                accountingService.postJournal(
                        new ErpDtos.CreateJournalRequest(
                                LocalDate.now(),
                                "GRN_QC_PASS",
                                req.inspectionId().toString(),
                                grnNumber,
                                "Accepted inventory from " + grn.get("sup_name") + " (" + grnNumber + ")",
                                List.of(
                                        new ErpDtos.JournalLineInput("1200", acceptedValue, 0, "INVENTORY_OPS", "Accepted goods " + grnNumber),
                                        new ErpDtos.JournalLineInput("2015", 0, acceptedValue, "INVENTORY_OPS", "GRNI accrual " + grnNumber)
                                )
                        ),
                        actorId
                );
            }
        } else if ("HOLD".equals(nextDecision)) {
            if (serialTracked) {
                UUID unitId = UUID.fromString(String.valueOf(insp.get("vehicle_unit_id")));
                serializedVehicleService.applyQualityAction(
                        unitId, new SerializedVehicleDtos.QualityActionRequest("HOLD", req.remarks().trim(), null), actorId, false
                );
            }
        } else { // FAIL
            dRejected = unitQty;
            dQcHold = -unitQty;
            if (serialTracked) {
                UUID unitId = UUID.fromString(String.valueOf(insp.get("vehicle_unit_id")));
                serializedVehicleService.applyQualityAction(
                        unitId, new SerializedVehicleDtos.QualityActionRequest("FAIL", req.remarks().trim(), null), actorId, false
                );
            } else {
                failNonSerializedQcHold(whId, skuId, unitQty, grnNumber, actorId, now);
            }
        }

        jdbc.update(
                "UPDATE grn_qc_inspections SET decision = ?, defect_code = ?, remarks = ?, checklist_json = ?, " +
                "inspected_by = COALESCE(inspected_by, ?), inspected_at = COALESCE(inspected_at, ?), " +
                "released_by = CASE WHEN ? = 'PASS' AND ? = 'HOLD' THEN ? ELSE released_by END, " +
                "released_at = CASE WHEN ? = 'PASS' AND ? = 'HOLD' THEN ? ELSE released_at END WHERE id = ?",
                nextDecision, req.defectCode(), req.remarks().trim(), req.checklistJson(),
                actorId, now, nextDecision, currentDecision, actorId, nextDecision, currentDecision, now, req.inspectionId()
        );

        if (dAccepted != 0 || dQcHold != 0 || dRejected != 0) {
            jdbc.update(
                    "UPDATE grn_lines SET accepted_qty = accepted_qty + ?, qc_hold_qty = qc_hold_qty + ?, rejected_qty = rejected_qty + ? WHERE id = ?",
                    dAccepted, dQcHold, dRejected, grnLineId
            );
            jdbc.update(
                    "UPDATE purchase_order_items SET accepted_qty = accepted_qty + ?, qc_hold_qty = qc_hold_qty + ?, rejected_qty = rejected_qty + ? WHERE id = ?",
                    dAccepted, dQcHold, dRejected, poLineId
            );
        }

        Map<String, Object> totals = jdbc.queryForMap(
                "SELECT COALESCE(SUM(received_qty),0) AS rx, COALESCE(SUM(accepted_qty),0) AS acc, " +
                "COALESCE(SUM(qc_hold_qty),0) AS hold, COALESCE(SUM(rejected_qty),0) AS rej FROM grn_lines WHERE grn_id = ?",
                grnId
        );
        long acc = ((Number) totals.get("acc")).longValue();
        long hold = ((Number) totals.get("hold")).longValue();
        long rej = ((Number) totals.get("rej")).longValue();
        String grnStatus;
        if (hold > 0) {
            grnStatus = "QC_IN_PROGRESS";
        } else if (acc > 0 && rej == 0) {
            grnStatus = "ACCEPTED";
        } else if (rej > 0 && acc == 0) {
            grnStatus = "REJECTED";
        } else {
            grnStatus = "PARTIALLY_ACCEPTED";
        }
        jdbc.update("UPDATE goods_receipt_notes SET status = ?, updated_at = ? WHERE id = ?", grnStatus, now, grnId);

        auditService.log(actorId, "GRN_QC_" + nextDecision, "GRN", grnNumber, "Inspection " + req.inspectionId() + ": " + req.remarks());
        return getGrn(grnId);
    }

    @Transactional
    public ProcurementGrnDtos.SupplierInvoiceView registerSupplierInvoice(
            ProcurementGrnDtos.RegisterSupplierInvoiceRequest req,
            UUID actorId
    ) {
        String idempotencyKey = req.idempotencyKey().trim();
        Optional<UUID> existingByKey = jdbc.query(
                "SELECT id FROM supplier_invoices WHERE idempotency_key = ?",
                (rs, i) -> UUID.fromString(rs.getString("id")),
                idempotencyKey
        ).stream().findFirst();
        if (existingByKey.isPresent()) {
            return getSupplierInvoice(existingByKey.get());
        }

        Map<String, Object> po = jdbc.queryForList(
                "SELECT p.id, p.po_number, p.supplier_id, p.status FROM purchase_orders p WHERE p.id = ? FOR UPDATE",
                req.poId()
        ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Purchase order not found: " + req.poId()));

        String poStatus = String.valueOf(po.get("status"));
        if (!Set.of("PARTIALLY_RECEIVED", "RECEIVED", "INVOICED").contains(poStatus)) {
            throw new BadRequestException("Cannot register supplier invoice before goods receipt (PO status: " + poStatus + ")");
        }

        UUID supplierId = UUID.fromString(String.valueOf(po.get("supplier_id")));
        String invoiceNo = req.invoiceNumber().trim().toUpperCase(Locale.ROOT);
        Integer dupInv = jdbc.queryForObject(
                "SELECT COUNT(*) FROM supplier_invoices WHERE supplier_id = ? AND UPPER(invoice_number) = ?",
                Integer.class, supplierId, invoiceNo
        );
        if (dupInv != null && dupInv > 0) {
            throw new ConflictException("Duplicate supplier invoice number for supplier: " + invoiceNo);
        }

        long subtotal = 0L;
        long tax = 0L;
        List<String> variances = new ArrayList<>();
        boolean qtyVar = false;
        boolean priceVar = false;
        boolean taxVar = false;

        List<Object[]> lineRows = new ArrayList<>();
        for (ProcurementGrnDtos.SupplierInvoiceLineInput line : req.lines()) {
            Map<String, Object> poLine = jdbc.queryForList(
                    "SELECT i.id, i.po_id, i.sku_id, i.accepted_qty, i.invoiced_qty, i.unit_cost_paise, i.tax_rate_bps, s.sku_code " +
                    "FROM purchase_order_items i JOIN sku_catalog s ON s.id = i.sku_id WHERE i.id = ? FOR UPDATE",
                    line.poLineId()
            ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("PO line not found: " + line.poLineId()));

            if (!UUID.fromString(String.valueOf(poLine.get("po_id"))).equals(req.poId())) {
                throw new BadRequestException("PO line does not belong to PO " + req.poId());
            }

            if (line.grnLineId() != null) {
                Map<String, Object> grnLine = jdbc.queryForList(
                        "SELECT gl.po_line_id, gl.accepted_qty, g.po_id FROM grn_lines gl JOIN goods_receipt_notes g ON g.id = gl.grn_id WHERE gl.id = ?",
                        line.grnLineId()
                ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("GRN line not found: " + line.grnLineId()));
                if (!UUID.fromString(String.valueOf(grnLine.get("po_line_id"))).equals(line.poLineId())) {
                    throw new BadRequestException("GRN line does not match PO line");
                }
            }

            int eligibleQty = ((Number) poLine.get("accepted_qty")).intValue() - ((Number) poLine.get("invoiced_qty")).intValue();
            long poUnitCost = ((Number) poLine.get("unit_cost_paise")).longValue();
            int poTaxBps = ((Number) poLine.get("tax_rate_bps")).intValue();
            String skuCode = String.valueOf(poLine.get("sku_code"));

            if (line.invoicedQty() > eligibleQty) {
                qtyVar = true;
                variances.add(skuCode + ": invoicedQty=" + line.invoicedQty() + " > eligibleAcceptedQty=" + eligibleQty);
            }
            if (line.unitCostPaise() != poUnitCost) {
                priceVar = true;
                variances.add(skuCode + ": invoicePrice=" + line.unitCostPaise() + " != poPrice=" + poUnitCost);
            }
            if (line.taxRateBps() != poTaxBps) {
                taxVar = true;
                variances.add(skuCode + ": invoiceTaxBps=" + line.taxRateBps() + " != poTaxBps=" + poTaxBps);
            }

            long lineSub = Math.multiplyExact((long) line.invoicedQty(), line.unitCostPaise());
            long lineTax = (lineSub * line.taxRateBps()) / 10000L;
            long lineTotal = Math.addExact(lineSub, lineTax);
            subtotal = Math.addExact(subtotal, lineSub);
            tax = Math.addExact(tax, lineTax);

            lineRows.add(new Object[]{
                    UUID.randomUUID(), line.poLineId(), line.grnLineId(),
                    UUID.fromString(String.valueOf(poLine.get("sku_id"))),
                    line.invoicedQty(), line.unitCostPaise(), line.taxRateBps(), lineTotal
            });
        }

        long total = Math.addExact(Math.addExact(subtotal, tax), req.freightPaise()) - req.discountPaise();
        if (total < 0) {
            throw new BadRequestException("Invoice total cannot be negative");
        }

        String matchStatus;
        if (qtyVar) matchStatus = "QUANTITY_VARIANCE";
        else if (priceVar) matchStatus = "PRICE_VARIANCE";
        else if (taxVar) matchStatus = "TAX_VARIANCE";
        else matchStatus = "MATCHED";

        UUID invoiceId = UUID.randomUUID();
        Timestamp now = Timestamp.from(Instant.now());
        try {
            jdbc.update(
                    "INSERT INTO supplier_invoices (id, supplier_id, po_id, invoice_number, invoice_date, subtotal_paise, tax_paise, " +
                    "freight_paise, discount_paise, total_paise, match_status, variance_notes, idempotency_key, created_by, created_at, updated_at) " +
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    invoiceId, supplierId, req.poId(), invoiceNo, Date.valueOf(req.invoiceDate()),
                    subtotal, tax, req.freightPaise(), req.discountPaise(), total, matchStatus,
                    variances.isEmpty() ? null : String.join("; ", variances), idempotencyKey, actorId, now, now
            );
        } catch (DataIntegrityViolationException ex) {
            Optional<UUID> raced = jdbc.query(
                    "SELECT id FROM supplier_invoices WHERE idempotency_key = ?",
                    (rs, i) -> UUID.fromString(rs.getString("id")),
                    idempotencyKey
            ).stream().findFirst();
            if (raced.isPresent()) {
                return getSupplierInvoice(raced.get());
            }
            throw new ConflictException("Duplicate supplier invoice number: " + invoiceNo);
        }

        for (Object[] lr : lineRows) {
            jdbc.update(
                    "INSERT INTO supplier_invoice_lines (id, invoice_id, po_line_id, grn_line_id, sku_id, invoiced_qty, unit_cost_paise, tax_rate_bps, line_total_paise) " +
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    lr[0], invoiceId, lr[1], lr[2], lr[3], lr[4], lr[5], lr[6], lr[7]
            );
        }

        auditService.log(actorId, "SUPPLIER_INVOICE_REGISTERED", "SUPPLIER_INVOICE", invoiceNo, "matchStatus=" + matchStatus);
        return getSupplierInvoice(invoiceId);
    }

    @Transactional
    public ProcurementGrnDtos.SupplierInvoiceView approveAndPostSupplierInvoice(UUID invoiceId, UUID actorId) {
        Map<String, Object> inv = jdbc.queryForList(
                "SELECT i.*, s.name AS sup_name, p.po_number FROM supplier_invoices i " +
                "JOIN suppliers s ON s.id = i.supplier_id JOIN purchase_orders p ON p.id = i.po_id WHERE i.id = ? FOR UPDATE",
                invoiceId
        ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Supplier invoice not found: " + invoiceId));

        String status = String.valueOf(inv.get("match_status"));
        if (Set.of("POSTED", "PAID", "CANCELLED").contains(status)) {
            throw new ConflictException("Supplier invoice already in status: " + status);
        }
        if (!"MATCHED".equals(status)) {
            throw new BadRequestException("Cannot approve/post supplier invoice with unresolved match status: " + status
                    + (inv.get("variance_notes") != null ? " (" + inv.get("variance_notes") + ")" : ""));
        }

        UUID poId = UUID.fromString(String.valueOf(inv.get("po_id")));
        List<Map<String, Object>> lines = jdbc.queryForList(
                "SELECT po_line_id, invoiced_qty FROM supplier_invoice_lines WHERE invoice_id = ?",
                invoiceId
        );
        for (Map<String, Object> line : lines) {
            UUID poLineId = UUID.fromString(String.valueOf(line.get("po_line_id")));
            int qty = ((Number) line.get("invoiced_qty")).intValue();
            Map<String, Object> poLine = jdbc.queryForMap(
                    "SELECT accepted_qty, invoiced_qty FROM purchase_order_items WHERE id = ? FOR UPDATE",
                    poLineId
            );
            int remaining = ((Number) poLine.get("accepted_qty")).intValue() - ((Number) poLine.get("invoiced_qty")).intValue();
            if (qty > remaining) {
                throw new ConflictException("Invoice quantity exceeds current eligible accepted quantity");
            }
            jdbc.update("UPDATE purchase_order_items SET invoiced_qty = invoiced_qty + ? WHERE id = ?", qty, poLineId);
        }

        long totalPaise = ((Number) inv.get("total_paise")).longValue();
        String invNumber = String.valueOf(inv.get("invoice_number"));
        ErpDtos.JournalEntryView je = accountingService.postJournal(
                new ErpDtos.CreateJournalRequest(
                        LocalDate.now(),
                        "SUPPLIER_INVOICE_POSTED",
                        invoiceId.toString(),
                        invNumber,
                        "GRNI cleared & AP recognized for " + inv.get("sup_name") + " (" + invNumber + ")",
                        List.of(
                                new ErpDtos.JournalLineInput("2015", totalPaise, 0, "INVENTORY_OPS", "Clear GRNI " + invNumber),
                                new ErpDtos.JournalLineInput("2010", 0, totalPaise, "INVENTORY_OPS", "Accounts Payable " + inv.get("sup_name"))
                        )
                ),
                actorId
        );

        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update(
                "UPDATE supplier_invoices SET match_status = 'POSTED', approved_by = ?, journal_entry_id = ?, updated_at = ? WHERE id = ?",
                actorId, je.id(), now, invoiceId
        );

        Integer uninvoiced = jdbc.queryForObject(
                "SELECT COALESCE(SUM(quantity - invoiced_qty), 0) FROM purchase_order_items WHERE po_id = ?",
                Integer.class, poId
        );
        if (uninvoiced != null && uninvoiced == 0) {
            jdbc.update("UPDATE purchase_orders SET status = 'INVOICED', updated_at = ? WHERE id = ?", now, poId);
        }

        auditService.log(actorId, "SUPPLIER_INVOICE_POSTED", "SUPPLIER_INVOICE", invNumber, "JE=" + je.journalNumber());
        return getSupplierInvoice(invoiceId);
    }

    @Transactional(readOnly = true)
    public List<ProcurementGrnDtos.SupplierInvoiceView> listSupplierInvoices() {
        List<UUID> ids = jdbc.queryForList("SELECT id FROM supplier_invoices ORDER BY created_at DESC", UUID.class);
        return ids.stream().map(this::getSupplierInvoice).toList();
    }

    @Transactional(readOnly = true)
    public ProcurementGrnDtos.SupplierInvoiceView getSupplierInvoice(UUID invoiceId) {
        ProcurementGrnDtos.SupplierInvoiceView base = jdbc.query(
                "SELECT i.*, s.name AS sup_name, p.po_number FROM supplier_invoices i " +
                "JOIN suppliers s ON s.id = i.supplier_id JOIN purchase_orders p ON p.id = i.po_id WHERE i.id = ?",
                (rs, i) -> new ProcurementGrnDtos.SupplierInvoiceView(
                        UUID.fromString(rs.getString("id")),
                        UUID.fromString(rs.getString("supplier_id")),
                        rs.getString("sup_name"),
                        UUID.fromString(rs.getString("po_id")),
                        rs.getString("po_number"),
                        rs.getString("invoice_number"),
                        rs.getDate("invoice_date").toLocalDate(),
                        rs.getLong("subtotal_paise"),
                        rs.getLong("tax_paise"),
                        rs.getLong("freight_paise"),
                        rs.getLong("discount_paise"),
                        rs.getLong("total_paise"),
                        rs.getString("match_status"),
                        rs.getString("variance_notes"),
                        rs.getString("journal_entry_id") == null ? null : UUID.fromString(rs.getString("journal_entry_id")),
                        rs.getTimestamp("created_at").toInstant(),
                        List.of()
                ),
                invoiceId
        ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Supplier invoice not found: " + invoiceId));

        List<ProcurementGrnDtos.SupplierInvoiceLineView> lines = jdbc.query(
                "SELECT l.*, s.sku_code FROM supplier_invoice_lines l JOIN sku_catalog s ON s.id = l.sku_id WHERE l.invoice_id = ?",
                (rs, i) -> new ProcurementGrnDtos.SupplierInvoiceLineView(
                        UUID.fromString(rs.getString("id")),
                        UUID.fromString(rs.getString("po_line_id")),
                        rs.getString("grn_line_id") == null ? null : UUID.fromString(rs.getString("grn_line_id")),
                        UUID.fromString(rs.getString("sku_id")),
                        rs.getString("sku_code"),
                        rs.getInt("invoiced_qty"),
                        rs.getLong("unit_cost_paise"),
                        rs.getInt("tax_rate_bps"),
                        rs.getLong("line_total_paise")
                ),
                invoiceId
        );

        return new ProcurementGrnDtos.SupplierInvoiceView(
                base.id(), base.supplierId(), base.supplierName(), base.poId(), base.poNumber(), base.invoiceNumber(),
                base.invoiceDate(), base.subtotalPaise(), base.taxPaise(), base.freightPaise(), base.discountPaise(),
                base.totalPaise(), base.matchStatus(), base.varianceNotes(), base.journalEntryId(), base.createdAt(), lines
        );
    }

    @Transactional(readOnly = true)
    public ProcurementGrnDtos.ProcurementReconciliationView getReconciliation() {
        List<String> discrepancies = new ArrayList<>();
        long poCount = count("SELECT COUNT(*) FROM purchase_orders");
        long grnCount = count("SELECT COUNT(*) FROM goods_receipt_notes");
        long pendingQc = count("SELECT COUNT(*) FROM grn_qc_inspections WHERE decision IN ('PENDING', 'HOLD')");

        Map<String, Object> qtyTotals = jdbc.queryForMap(
                "SELECT COALESCE(SUM(quantity),0) AS ord, COALESCE(SUM(received_qty),0) AS rx, " +
                "COALESCE(SUM(accepted_qty),0) AS acc, COALESCE(SUM(qc_hold_qty),0) AS hold, " +
                "COALESCE(SUM(rejected_qty),0) AS rej, COALESCE(SUM(invoiced_qty),0) AS inv FROM purchase_order_items"
        );
        long ord = ((Number) qtyTotals.get("ord")).longValue();
        long rx = ((Number) qtyTotals.get("rx")).longValue();
        long acc = ((Number) qtyTotals.get("acc")).longValue();
        long hold = ((Number) qtyTotals.get("hold")).longValue();
        long rej = ((Number) qtyTotals.get("rej")).longValue();
        long inv = ((Number) qtyTotals.get("inv")).longValue();

        if (acc + hold + rej != rx) {
            discrepancies.add("PO line quantity invariant failed: accepted(" + acc + ")+hold(" + hold + ")+rejected(" + rej + ") != received(" + rx + ")");
        }

        long invDebit = count("SELECT COALESCE(SUM(jl.debit_paise), 0) FROM journal_lines jl JOIN chart_of_accounts c ON c.id = jl.account_id JOIN journal_entries je ON je.id = jl.journal_entry_id WHERE c.code = '1200' AND je.source_type = 'GRN_QC_PASS'");
        long grniCredit = count("SELECT COALESCE(SUM(jl.credit_paise), 0) FROM journal_lines jl JOIN chart_of_accounts c ON c.id = jl.account_id WHERE c.code = '2015'");
        long grniDebit = count("SELECT COALESCE(SUM(jl.debit_paise), 0) FROM journal_lines jl JOIN chart_of_accounts c ON c.id = jl.account_id WHERE c.code = '2015'");
        long apCredit = count("SELECT COALESCE(SUM(jl.credit_paise), 0) FROM journal_lines jl JOIN chart_of_accounts c ON c.id = jl.account_id JOIN journal_entries je ON je.id = jl.journal_entry_id WHERE c.code = '2010' AND je.source_type = 'SUPPLIER_INVOICE_POSTED'");

        if (invDebit != grniCredit) {
            discrepancies.add("Accepted GRN inventory debit (" + invDebit + ") != GRNI credit (" + grniCredit + ")");
        }
        if (grniDebit != apCredit) {
            discrepancies.add("GRNI clearing debit (" + grniDebit + ") != Supplier AP credit (" + apCredit + ")");
        }
        var svRec = serializedVehicleService.reconcile(false);
        if (!svRec.balanced()) {
            discrepancies.addAll(svRec.discrepancies());
        }

        return new ProcurementGrnDtos.ProcurementReconciliationView(
                poCount, grnCount, pendingQc, ord, rx, acc, hold, rej, inv,
                invDebit, grniCredit, grniDebit, grniCredit - grniDebit, apCredit,
                discrepancies.isEmpty(), discrepancies
        );
    }

    private void addNonSerializedQcHoldStock(UUID whId, UUID skuId, int qty, String grnNumber, UUID actorId, Timestamp now) {
        jdbc.update(
                "INSERT INTO warehouse_stock_balances (id, warehouse_id, sku_id, on_hand_qty, reserved_qty, damaged_qty, qc_hold_qty, demo_qty, version, updated_at) " +
                "SELECT ?, ?, ?, 0, 0, 0, 0, 0, 0, ? WHERE NOT EXISTS (SELECT 1 FROM warehouse_stock_balances WHERE warehouse_id = ? AND sku_id = ?)",
                UUID.randomUUID(), whId, skuId, now, whId, skuId
        );
        jdbc.update(
                "UPDATE warehouse_stock_balances SET on_hand_qty = on_hand_qty + ?, qc_hold_qty = qc_hold_qty + ?, updated_at = ? " +
                "WHERE warehouse_id = ? AND sku_id = ?",
                qty, qty, now, whId, skuId
        );
        String moveNo = "MOV-GRN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        jdbc.update(
                "INSERT INTO warehouse_stock_movements (id, movement_number, warehouse_id, sku_id, movement_type, delta_on_hand, delta_reserved, delta_damaged, delta_qc_hold, delta_demo_qty, unit_cost_paise, reference_type, reference_id, reason, approval_status, actor_user_id, created_at) " +
                "VALUES (?, ?, ?, ?, 'PURCHASE_RECEIPT', ?, 0, 0, ?, 0, 0, 'GRN', ?, ?, 'APPROVED', ?, ?)",
                UUID.randomUUID(), moveNo, whId, skuId, qty, qty, grnNumber, "GRN physical receipt (QC pending)", actorId, now
        );
    }

    private void releaseNonSerializedQcHold(UUID whId, UUID skuId, int qty, String grnNumber, UUID actorId, Timestamp now) {
        jdbc.update(
                "UPDATE warehouse_stock_balances SET qc_hold_qty = qc_hold_qty - ?, updated_at = ? WHERE warehouse_id = ? AND sku_id = ? AND qc_hold_qty >= ?",
                qty, now, whId, skuId, qty
        );
        String moveNo = "MOV-QCP-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        jdbc.update(
                "INSERT INTO warehouse_stock_movements (id, movement_number, warehouse_id, sku_id, movement_type, delta_on_hand, delta_reserved, delta_damaged, delta_qc_hold, delta_demo_qty, unit_cost_paise, reference_type, reference_id, reason, approval_status, actor_user_id, created_at) " +
                "VALUES (?, ?, ?, ?, 'ADJUSTMENT', 0, 0, 0, ?, 0, 0, 'GRN', ?, ?, 'APPROVED', ?, ?)",
                UUID.randomUUID(), moveNo, whId, skuId, -qty, grnNumber, "GRN QC PASS released to AVAILABLE", actorId, now
        );
    }

    private void failNonSerializedQcHold(UUID whId, UUID skuId, int qty, String grnNumber, UUID actorId, Timestamp now) {
        jdbc.update(
                "UPDATE warehouse_stock_balances SET qc_hold_qty = qc_hold_qty - ?, damaged_qty = damaged_qty + ?, updated_at = ? WHERE warehouse_id = ? AND sku_id = ? AND qc_hold_qty >= ?",
                qty, qty, now, whId, skuId, qty
        );
        String moveNo = "MOV-QCF-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        jdbc.update(
                "INSERT INTO warehouse_stock_movements (id, movement_number, warehouse_id, sku_id, movement_type, delta_on_hand, delta_reserved, delta_damaged, delta_qc_hold, delta_demo_qty, unit_cost_paise, reference_type, reference_id, reason, approval_status, actor_user_id, created_at) " +
                "VALUES (?, ?, ?, ?, 'DAMAGED', 0, 0, ?, ?, 0, 0, 'GRN', ?, ?, 'APPROVED', ?, ?)",
                UUID.randomUUID(), moveNo, whId, skuId, qty, -qty, grnNumber, "GRN QC FAIL quarantined", actorId, now
        );
    }

    private long count(String sql, Object... args) {
        Long c = jdbc.queryForObject(sql, Long.class, args);
        return c != null ? c : 0L;
    }
}
