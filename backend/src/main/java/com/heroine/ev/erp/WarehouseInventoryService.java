package com.heroine.ev.erp;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

@Service
public class WarehouseInventoryService {

    private static final Set<String> WAREHOUSE_TYPES = Set.of("CENTRAL", "REGIONAL", "DEALER", "DISTRIBUTOR");
    private static final Set<String> SKU_CATEGORIES = Set.of("VEHICLE", "BATTERY", "CHARGER", "MOTOR", "CONTROLLER", "SPARE_PART", "ACCESSORY");
    private static final Set<String> MOVEMENT_TYPES = Set.of(
            "OPENING", "PURCHASE_RECEIPT", "TRANSFER_IN", "TRANSFER_OUT",
            "SALE_ALLOCATION", "RESERVATION", "DAMAGED", "RETURN", "ADJUSTMENT"
    );

    private final JdbcTemplate jdbc;
    private final AuditService auditService;

    public WarehouseInventoryService(JdbcTemplate jdbc, AuditService auditService) {
        this.jdbc = jdbc;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<ErpDtos.WarehouseView> listWarehouses() {
        return jdbc.query(
                "SELECT id, code, name, city, state, warehouse_type, active FROM warehouses ORDER BY code ASC",
                (rs, rowNum) -> new ErpDtos.WarehouseView(
                        UUID.fromString(rs.getString("id")), rs.getString("code"), rs.getString("name"),
                        rs.getString("city"), rs.getString("state"), rs.getString("warehouse_type"), rs.getBoolean("active")
                )
        );
    }

    @Transactional
    public ErpDtos.WarehouseView createWarehouse(ErpDtos.CreateWarehouseRequest req, UUID actorId) {
        String code = req.code().trim().toUpperCase(Locale.ROOT);
        String type = req.warehouseType().trim().toUpperCase(Locale.ROOT);
        if (!WAREHOUSE_TYPES.contains(type)) {
            throw new BadRequestException("Unsupported warehouseType: " + type);
        }
        Integer cnt = jdbc.queryForObject("SELECT COUNT(*) FROM warehouses WHERE code = ?", Integer.class, code);
        if (cnt != null && cnt > 0) {
            throw new ConflictException("Warehouse code already exists: " + code);
        }
        UUID id = UUID.randomUUID();
        jdbc.update(
                "INSERT INTO warehouses (id, code, name, city, state, warehouse_type, active, created_at) VALUES (?, ?, ?, ?, ?, ?, TRUE, ?)",
                id, code, req.name().trim(), req.city().trim(), req.state().trim(), type, Timestamp.from(Instant.now())
        );
        auditService.log(actorId, "WAREHOUSE_CREATED", "WAREHOUSE", code, req.name());
        return new ErpDtos.WarehouseView(id, code, req.name().trim(), req.city().trim(), req.state().trim(), type, true);
    }

    @Transactional(readOnly = true)
    public List<ErpDtos.SkuView> listSkus() {
        return jdbc.query(
                "SELECT id, sku_code, name, category, unit_cost_paise, selling_price_paise, tax_rate_bps, reorder_threshold, serial_tracked FROM sku_catalog WHERE active = TRUE ORDER BY sku_code ASC",
                (rs, rowNum) -> new ErpDtos.SkuView(
                        UUID.fromString(rs.getString("id")), rs.getString("sku_code"), rs.getString("name"),
                        rs.getString("category"), rs.getLong("unit_cost_paise"), rs.getLong("selling_price_paise"),
                        rs.getInt("tax_rate_bps"), rs.getInt("reorder_threshold"), rs.getBoolean("serial_tracked")
                )
        );
    }

    @Transactional
    public ErpDtos.SkuView createSku(ErpDtos.CreateSkuRequest req, UUID actorId) {
        String code = req.skuCode().trim().toUpperCase(Locale.ROOT);
        String cat = req.category().trim().toUpperCase(Locale.ROOT);
        if (!SKU_CATEGORIES.contains(cat)) {
            throw new BadRequestException("Unsupported SKU category: " + cat);
        }
        Integer cnt = jdbc.queryForObject("SELECT COUNT(*) FROM sku_catalog WHERE sku_code = ?", Integer.class, code);
        if (cnt != null && cnt > 0) {
            throw new ConflictException("SKU code already exists: " + code);
        }
        UUID id = UUID.randomUUID();
        jdbc.update(
                "INSERT INTO sku_catalog (id, sku_code, name, category, unit_cost_paise, selling_price_paise, tax_rate_bps, reorder_threshold, serial_tracked, active, created_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, ?)",
                id, code, req.name().trim(), cat, req.unitCostPaise(), req.sellingPricePaise(),
                req.taxRateBps(), req.reorderThreshold(), req.serialTracked(), Timestamp.from(Instant.now())
        );
        auditService.log(actorId, "SKU_CREATED", "SKU", code, req.name());
        return new ErpDtos.SkuView(id, code, req.name().trim(), cat, req.unitCostPaise(), req.sellingPricePaise(), req.taxRateBps(), req.reorderThreshold(), req.serialTracked());
    }

    @Transactional(readOnly = true)
    public List<ErpDtos.StockBalanceView> listBalances() {
        return jdbc.query(
                "SELECT w.id AS wh_id, w.code AS wh_code, w.name AS wh_name, s.id AS sku_id, s.sku_code, s.name AS sku_name, s.category, " +
                        "b.on_hand_qty, b.reserved_qty, b.damaged_qty, b.qc_hold_qty, b.demo_qty, s.unit_cost_paise, s.reorder_threshold " +
                        "FROM warehouse_stock_balances b " +
                        "JOIN warehouses w ON w.id = b.warehouse_id " +
                        "JOIN sku_catalog s ON s.id = b.sku_id ORDER BY w.code, s.sku_code",
                (rs, rowNum) -> {
                    int onHand = rs.getInt("on_hand_qty");
                    int reserved = rs.getInt("reserved_qty");
                    int damaged = rs.getInt("damaged_qty");
                    int qcHold = rs.getInt("qc_hold_qty");
                    int demoQty = rs.getInt("demo_qty");
                    int available = onHand - reserved - damaged - qcHold - demoQty;
                    long unitCost = rs.getLong("unit_cost_paise");
                    int threshold = rs.getInt("reorder_threshold");
                    return new ErpDtos.StockBalanceView(
                            UUID.fromString(rs.getString("wh_id")), rs.getString("wh_code"), rs.getString("wh_name"),
                            UUID.fromString(rs.getString("sku_id")), rs.getString("sku_code"), rs.getString("sku_name"), rs.getString("category"),
                            onHand, reserved, damaged, available, (long) onHand * unitCost, available <= threshold
                    );
                }
        );
    }

    @Transactional
    public ErpDtos.StockBalanceView recordMovement(ErpDtos.StockMovementRequest req, UUID actorId) {
        String type = req.movementType().trim().toUpperCase(Locale.ROOT);
        if (!MOVEMENT_TYPES.contains(type)) {
            throw new BadRequestException("Unsupported movementType: " + type);
        }
        UUID whId = resolveWarehouseId(req.warehouseCode());
        SkuCost sku = resolveSku(req.skuCode());

        int dOnHand = req.deltaOnHand();
        int dRes = req.deltaReserved() == null ? 0 : req.deltaReserved();
        int dDmg = req.deltaDamaged() == null ? 0 : req.deltaDamaged();

        // Ensure balance row exists, then acquire pessimistic row lock (FOR UPDATE)
        jdbc.update(
                "INSERT INTO warehouse_stock_balances (id, warehouse_id, sku_id, on_hand_qty, reserved_qty, damaged_qty, version, updated_at) " +
                        "SELECT ?, ?, ?, 0, 0, 0, 0, ? WHERE NOT EXISTS (SELECT 1 FROM warehouse_stock_balances WHERE warehouse_id = ? AND sku_id = ?)",
                UUID.randomUUID(), whId, sku.id(), Timestamp.from(Instant.now()), whId, sku.id()
        );

        Map<String, Object> bal = jdbc.queryForMap(
                "SELECT id, on_hand_qty, reserved_qty, damaged_qty, qc_hold_qty, demo_qty FROM warehouse_stock_balances WHERE warehouse_id = ? AND sku_id = ? FOR UPDATE",
                whId, sku.id()
        );
        int curOnHand = ((Number) bal.get("on_hand_qty")).intValue();
        int curRes = ((Number) bal.get("reserved_qty")).intValue();
        int curDmg = ((Number) bal.get("damaged_qty")).intValue();
        int curQcHold = ((Number) bal.get("qc_hold_qty")).intValue();
        int curDemo = ((Number) bal.get("demo_qty")).intValue();

        int nextOnHand = curOnHand + dOnHand;
        int nextRes = curRes + dRes;
        int nextDmg = curDmg + dDmg;
        if (nextOnHand < 0 || nextRes < 0 || nextDmg < 0) {
            throw new ConflictException("Insufficient stock for SKU " + req.skuCode() + " at warehouse " + req.warehouseCode());
        }
        if (nextRes + nextDmg + curQcHold + curDemo > nextOnHand) {
            throw new ConflictException("Reserved + damaged + QC hold + demo quantity cannot exceed on-hand stock for SKU " + req.skuCode());
        }

        jdbc.update(
                "UPDATE warehouse_stock_balances SET on_hand_qty = ?, reserved_qty = ?, damaged_qty = ?, version = version + 1, updated_at = ? WHERE id = ?",
                nextOnHand, nextRes, nextDmg, Timestamp.from(Instant.now()), bal.get("id")
        );

        String moveNo = "MOV-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        jdbc.update(
                "INSERT INTO warehouse_stock_movements (id, movement_number, warehouse_id, sku_id, movement_type, delta_on_hand, delta_reserved, delta_damaged, unit_cost_paise, reference_type, reference_id, reason, approval_status, actor_user_id, created_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'APPROVED', ?, ?)",
                UUID.randomUUID(), moveNo, whId, sku.id(), type, dOnHand, dRes, dDmg, sku.unitCostPaise(),
                req.referenceType(), req.referenceId(), req.reason().trim(), actorId, Timestamp.from(Instant.now())
        );

        auditService.log(actorId, "WAREHOUSE_STOCK_" + type, "SKU", req.skuCode(),
                "WH=" + req.warehouseCode() + " deltaOnHand=" + dOnHand + " newOnHand=" + nextOnHand);

        return listBalances().stream()
                .filter(b -> b.warehouseId().equals(whId) && b.skuId().equals(sku.id()))
                .findFirst()
                .orElseThrow();
    }

    @Transactional
    public void transferStock(ErpDtos.StockTransferRequest req, UUID actorId) {
        if (req.fromWarehouseCode().trim().equalsIgnoreCase(req.toWarehouseCode().trim())) {
            throw new BadRequestException("Source and destination warehouses must differ");
        }
        String transferRef = "TRF-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        recordMovement(new ErpDtos.StockMovementRequest(
                req.fromWarehouseCode(), req.skuCode(), "TRANSFER_OUT", -req.quantity(), 0, 0,
                req.reason(), "STOCK_TRANSFER", transferRef), actorId);
        recordMovement(new ErpDtos.StockMovementRequest(
                req.toWarehouseCode(), req.skuCode(), "TRANSFER_IN", req.quantity(), 0, 0,
                req.reason(), "STOCK_TRANSFER", transferRef), actorId);
    }

    @Transactional(readOnly = true)
    public ErpDtos.InventoryReconciliationReport reconcile() {
        Integer mismatches = jdbc.queryForObject(
                "SELECT COUNT(*) FROM warehouse_stock_balances b " +
                        "WHERE b.on_hand_qty <> COALESCE((SELECT SUM(m.delta_on_hand) FROM warehouse_stock_movements m WHERE m.warehouse_id = b.warehouse_id AND m.sku_id = b.sku_id), 0)",
                Integer.class
        );
        Integer transferImbalance = jdbc.queryForObject(
                "SELECT COUNT(*) FROM (SELECT reference_id FROM warehouse_stock_movements WHERE reference_type = 'STOCK_TRANSFER' GROUP BY reference_id HAVING SUM(delta_on_hand) <> 0) t",
                Integer.class
        );
        List<ErpDtos.ReconciliationCheck> checks = List.of(
                new ErpDtos.ReconciliationCheck("Balance equals sum of immutable stock movements",
                        mismatches != null && mismatches == 0, "Mismatched slots: " + mismatches),
                new ErpDtos.ReconciliationCheck("All inter-warehouse transfers net to zero",
                        transferImbalance != null && transferImbalance == 0, "Unbalanced transfers: " + transferImbalance)
        );
        return new ErpDtos.InventoryReconciliationReport(checks.stream().allMatch(ErpDtos.ReconciliationCheck::passed), checks);
    }

    private UUID resolveWarehouseId(String code) {
        List<UUID> ids = jdbc.query(
                "SELECT id FROM warehouses WHERE code = ? AND active = TRUE",
                (rs, rowNum) -> UUID.fromString(rs.getString("id")),
                code.trim().toUpperCase(Locale.ROOT)
        );
        if (ids.isEmpty()) {
            throw new BadRequestException("Active warehouse not found: " + code);
        }
        return ids.get(0);
    }

    private record SkuCost(UUID id, long unitCostPaise) {}

    private SkuCost resolveSku(String code) {
        List<SkuCost> rows = jdbc.query(
                "SELECT id, unit_cost_paise FROM sku_catalog WHERE sku_code = ? AND active = TRUE",
                (rs, rowNum) -> new SkuCost(UUID.fromString(rs.getString("id")), rs.getLong("unit_cost_paise")),
                code.trim().toUpperCase(Locale.ROOT)
        );
        if (rows.isEmpty()) {
            throw new BadRequestException("Active SKU not found: " + code);
        }
        return rows.get(0);
    }
}
