package com.heroine.ev.erp;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.common.response.PageResponse;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

@Service
public class SerializedVehicleService {

    private static final Set<String> INITIAL_STATUSES = Set.of("RECEIVED", "QC_PENDING");
    private static final Set<String> ALLOWED_PHASE_57_1_OWNERSHIP = Set.of("COMPANY_OWNED", "CONSIGNMENT");
    private static final Set<String> QC_BUCKET_STATUSES = Set.of("RECEIVED", "QC_PENDING", "QC_HOLD", "RETURNED");

    private static final Map<String, Set<String>> ALLOWED_TRANSITIONS = Map.ofEntries(
            Map.entry("RECEIVED", Set.of("QC_PENDING", "QC_HOLD", "DAMAGED", "RETIRED")),
            Map.entry("QC_PENDING", Set.of("QC_HOLD", "DAMAGED", "RETIRED")),
            Map.entry("QC_HOLD", Set.of("DAMAGED", "RETIRED")),
            Map.entry("AVAILABLE", Set.of("RESERVED", "ALLOCATED", "DEMO", "QC_HOLD", "DAMAGED", "SERVICE_HOLD", "RETIRED")),
            Map.entry("RESERVED", Set.of("ALLOCATED", "AVAILABLE", "RETIRED")),
            Map.entry("ALLOCATED", Set.of("AVAILABLE")),
            Map.entry("DEMO", Set.of("AVAILABLE", "SERVICE_HOLD", "RETIRED")),
            Map.entry("SOLD", Set.of("RETURNED")),
            Map.entry("DELIVERED", Set.of("RETURNED", "SERVICE_HOLD")),
            Map.entry("RETURNED", Set.of("QC_PENDING", "QC_HOLD", "DAMAGED", "RETIRED")),
            Map.entry("DAMAGED", Set.of("SERVICE_HOLD", "QC_PENDING", "RETIRED")),
            Map.entry("SERVICE_HOLD", Set.of("QC_PENDING", "DAMAGED", "RETIRED")),
            Map.entry("RETIRED", Set.of())
    );

    private record SchemaTables(
            String vehicles,
            String components,
            String componentsCurrent,
            String history,
            String warehouses,
            String skus,
            String balances,
            String movements
    ) {}

    private static final SchemaTables PROD_TABLES = new SchemaTables(
            "serialized_vehicles",
            "serialized_vehicle_components",
            "serialized_vehicle_component_current",
            "serialized_vehicle_history",
            "warehouses",
            "sku_catalog",
            "warehouse_stock_balances",
            "warehouse_stock_movements"
    );

    private static final SchemaTables DEMO_TABLES = new SchemaTables(
            "demo_workspace.demo_serialized_vehicles",
            "demo_workspace.demo_serialized_vehicle_components",
            "demo_workspace.demo_serialized_vehicle_component_current",
            "demo_workspace.demo_serialized_vehicle_history",
            "demo_workspace.demo_warehouses",
            "demo_workspace.demo_skus",
            "demo_workspace.demo_stock_balances",
            "demo_workspace.demo_stock_movements"
    );

    private final JdbcTemplate jdbc;
    private final AuditService auditService;

    public SerializedVehicleService(JdbcTemplate jdbc, AuditService auditService) {
        this.jdbc = jdbc;
        this.auditService = auditService;
    }

    private SchemaTables tables(boolean demo) {
        return demo ? DEMO_TABLES : PROD_TABLES;
    }

    @Transactional(readOnly = true)
    public PageResponse<SerializedVehicleDtos.VehicleUnitView> listVehicles(
            String q,
            String warehouseCode,
            String model,
            String inventoryStatus,
            String qualityStatus,
            int page,
            int size,
            boolean demo
    ) {
        SchemaTables t = tables(demo);
        StringBuilder where = new StringBuilder(" WHERE 1=1 ");
        List<Object> params = new ArrayList<>();

        if (q != null && !q.isBlank()) {
            String like = "%" + q.trim().toUpperCase(Locale.ROOT) + "%";
            where.append("AND (UPPER(v.vin) LIKE ? OR UPPER(v.asset_code) LIKE ? OR UPPER(v.motor_serial) LIKE ? OR UPPER(v.battery_serial) LIKE ? OR UPPER(COALESCE(v.charger_serial, '')) LIKE ?) ");
            params.addAll(List.of(like, like, like, like, like));
        }
        if (warehouseCode != null && !warehouseCode.isBlank()) {
            where.append("AND UPPER(w.code) = ? ");
            params.add(warehouseCode.trim().toUpperCase(Locale.ROOT));
        }
        if (model != null && !model.isBlank()) {
            where.append("AND UPPER(v.vehicle_model) LIKE ? ");
            params.add("%" + model.trim().toUpperCase(Locale.ROOT) + "%");
        }
        if (inventoryStatus != null && !inventoryStatus.isBlank()) {
            where.append("AND v.inventory_status = ? ");
            params.add(inventoryStatus.trim().toUpperCase(Locale.ROOT));
        }
        if (qualityStatus != null && !qualityStatus.isBlank()) {
            where.append("AND v.quality_status = ? ");
            params.add(qualityStatus.trim().toUpperCase(Locale.ROOT));
        }

        String fromJoin = "FROM " + t.vehicles + " v " +
                "LEFT JOIN " + t.warehouses + " w ON w.id = v.warehouse_id " +
                "LEFT JOIN " + t.skus + " s ON s.id = v.sku_id ";

        Long totalObj = jdbc.queryForObject("SELECT COUNT(*) " + fromJoin + where, Long.class, params.toArray());
        long total = totalObj != null ? totalObj : 0L;

        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        int offset = safePage * safeSize;

        List<Object> pageParams = new ArrayList<>(params);
        pageParams.add(safeSize);
        pageParams.add(offset);

        List<SerializedVehicleDtos.VehicleUnitView> items = jdbc.query(
                "SELECT v.*, w.code AS warehouse_code, w.name AS warehouse_name, s.sku_code AS sku_code " +
                fromJoin + where + "ORDER BY v.created_at DESC LIMIT ? OFFSET ?",
                this::mapUnit,
                pageParams.toArray()
        );
        int totalPages = Math.max(1, (int) Math.ceil((double) total / safeSize));
        return new PageResponse<>(items, safePage, safeSize, total, totalPages);
    }

    @Transactional(readOnly = true)
    public SerializedVehicleDtos.VehicleUnitDetailView getDetail(UUID id, boolean demo) {
        SchemaTables t = tables(demo);
        SerializedVehicleDtos.VehicleUnitView unit = jdbc.query(
                "SELECT v.*, w.code AS warehouse_code, w.name AS warehouse_name, s.sku_code AS sku_code " +
                "FROM " + t.vehicles + " v " +
                "LEFT JOIN " + t.warehouses + " w ON w.id = v.warehouse_id " +
                "LEFT JOIN " + t.skus + " s ON s.id = v.sku_id WHERE v.id = ?",
                this::mapUnit, id
        ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Vehicle unit not found"));

        Map<String, String> currentMap = new HashMap<>();
        jdbc.query(
                "SELECT component_type, serial_number, assigned_at FROM " + t.componentsCurrent + " WHERE vehicle_unit_id = ?",
                (rs) -> {
                    currentMap.put(
                            rs.getString("component_type"),
                            rs.getString("serial_number") + "::" + rs.getTimestamp("assigned_at").toInstant().toEpochMilli()
                    );
                },
                id
        );

        List<SerializedVehicleDtos.ComponentHistoryView> components = jdbc.query(
                "SELECT * FROM " + t.components + " WHERE vehicle_unit_id = ? ORDER BY assigned_at DESC, removed_at DESC",
                (rs, i) -> {
                    String compType = rs.getString("component_type");
                    String serial = rs.getString("serial_number");
                    Instant assignedAt = rs.getTimestamp("assigned_at").toInstant();
                    Instant removedAt = rs.getTimestamp("removed_at") == null ? null : rs.getTimestamp("removed_at").toInstant();
                    String eventType = rs.getString("event_type");
                    boolean isCurrent = "INSTALLED".equals(eventType)
                            && removedAt == null
                            && (serial + "::" + assignedAt.toEpochMilli()).equals(currentMap.get(compType));
                    return new SerializedVehicleDtos.ComponentHistoryView(
                            UUID.fromString(rs.getString("id")),
                            UUID.fromString(rs.getString("vehicle_unit_id")),
                            compType,
                            serial,
                            isCurrent,
                            assignedAt,
                            removedAt,
                            rs.getString("reason"),
                            rs.getString("actor_user_id") == null ? null : UUID.fromString(rs.getString("actor_user_id"))
                    );
                },
                id
        );

        List<SerializedVehicleDtos.VehicleHistoryView> history = jdbc.query(
                "SELECT * FROM " + t.history + " WHERE vehicle_unit_id = ? ORDER BY created_at DESC",
                (rs, i) -> new SerializedVehicleDtos.VehicleHistoryView(
                        UUID.fromString(rs.getString("id")),
                        UUID.fromString(rs.getString("vehicle_unit_id")),
                        rs.getString("event_type"),
                        rs.getString("from_warehouse_id") == null ? null : UUID.fromString(rs.getString("from_warehouse_id")),
                        rs.getString("to_warehouse_id") == null ? null : UUID.fromString(rs.getString("to_warehouse_id")),
                        rs.getString("from_status"),
                        rs.getString("to_status"),
                        rs.getString("from_quality_status"),
                        rs.getString("to_quality_status"),
                        rs.getString("from_custodian"),
                        rs.getString("to_custodian"),
                        rs.getString("reference_code"),
                        rs.getString("notes"),
                        UUID.fromString(rs.getString("actor_user_id")),
                        rs.getTimestamp("created_at").toInstant()
                ),
                id
        );
        return new SerializedVehicleDtos.VehicleUnitDetailView(unit, components, history);
    }

    @Transactional
    public SerializedVehicleDtos.VehicleUnitView registerVehicle(
            SerializedVehicleDtos.RegisterVehicleUnitRequest req,
            UUID actorId,
            boolean demo
    ) {
        SchemaTables t = tables(demo);
        String vin = req.vin().trim().toUpperCase(Locale.ROOT);
        String motor = req.motorSerial().trim().toUpperCase(Locale.ROOT);
        String battery = req.batterySerial().trim().toUpperCase(Locale.ROOT);
        String charger = (req.chargerSerial() == null || req.chargerSerial().isBlank())
                ? null : req.chargerSerial().trim().toUpperCase(Locale.ROOT);

        if (req.custodianType() != null && !req.custodianType().isBlank()
                && !"WAREHOUSE".equalsIgnoreCase(req.custodianType().trim())) {
            throw new BadRequestException("Phase 57.1 supports WAREHOUSE custody only for initial vehicle registration");
        }
        if (req.qualityStatus() != null && !req.qualityStatus().isBlank()
                && !"PENDING".equalsIgnoreCase(req.qualityStatus().trim())) {
            throw new BadRequestException("New vehicle registrations must start with qualityStatus PENDING");
        }
        String inventoryStatus = (req.inventoryStatus() == null || req.inventoryStatus().isBlank())
                ? "QC_PENDING" : req.inventoryStatus().trim().toUpperCase(Locale.ROOT);
        if (!INITIAL_STATUSES.contains(inventoryStatus)) {
            throw new BadRequestException("New vehicle registration cannot bypass inspection; allowed initial statuses: RECEIVED, QC_PENDING");
        }
        String qualityStatus = "PENDING";

        String whCode = req.warehouseCode().trim().toUpperCase(Locale.ROOT);
        var whRow = jdbc.query(
                "SELECT id, name FROM " + t.warehouses + " WHERE UPPER(code) = ? AND active = TRUE",
                (rs, i) -> new Object[]{UUID.fromString(rs.getString("id")), rs.getString("name")},
                whCode
        ).stream().findFirst().orElseThrow(() -> new BadRequestException("Active warehouse not found: " + whCode));
        UUID whId = (UUID) whRow[0];
        String whName = (String) whRow[1];

        // Mandatory active VEHICLE serial_tracked SKU
        if (req.skuCode() == null || req.skuCode().isBlank()) {
            throw new BadRequestException("An active serial-tracked VEHICLE SKU code is required");
        }
        String skuSql = demo
                ? "SELECT id, category, serial_tracked, TRUE AS active FROM " + t.skus + " WHERE UPPER(sku_code) = ?"
                : "SELECT id, category, serial_tracked, active FROM " + t.skus + " WHERE UPPER(sku_code) = ?";
        var skuRow = jdbc.query(
                skuSql,
                (rs, i) -> new Object[]{
                        UUID.fromString(rs.getString("id")),
                        rs.getString("category"),
                        rs.getBoolean("serial_tracked"),
                        rs.getBoolean("active")
                },
                req.skuCode().trim().toUpperCase(Locale.ROOT)
        ).stream().findFirst().orElseThrow(() -> new BadRequestException("SKU not found: " + req.skuCode()));

        if (!Boolean.TRUE.equals(skuRow[3])) {
            throw new BadRequestException("SKU is inactive: " + req.skuCode());
        }
        if (!"VEHICLE".equalsIgnoreCase(String.valueOf(skuRow[1]))) {
            throw new BadRequestException("SKU category must be VEHICLE: " + req.skuCode());
        }
        if (!Boolean.TRUE.equals(skuRow[2])) {
            throw new BadRequestException("SKU must be serial_tracked: " + req.skuCode());
        }
        UUID skuId = (UUID) skuRow[0];

        String ownershipType = normalizeOrDefault(req.ownershipType(), "COMPANY_OWNED", ALLOWED_PHASE_57_1_OWNERSHIP, "ownershipType");
        String assetCode = (req.assetCode() == null || req.assetCode().isBlank())
                ? (demo ? "DEMO-AST-" : "HRN-AST-") + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT)
                : req.assetCode().trim().toUpperCase(Locale.ROOT);

        assertUniqueSerials(t, assetCode, vin, motor, battery, charger);

        UUID id = UUID.randomUUID();
        Timestamp now = Timestamp.from(Instant.now());
        String ownerParty = (req.ownerPartyName() == null || req.ownerPartyName().isBlank())
                ? (demo ? "DEMO HEROINE-EV" : "HEROINE-EV") : req.ownerPartyName().trim();

        try {
            jdbc.update(
                    "INSERT INTO " + t.vehicles + " (id, asset_code, vin, sku_id, vehicle_model, variant_name, colorway, " +
                    "motor_serial, battery_serial, charger_serial, warehouse_id, location_label, custodian_type, custodian_id, " +
                    "custodian_name, ownership_type, owner_party_name, quality_status, inventory_status, acquisition_ref, version, created_at, updated_at) " +
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'WAREHOUSE', ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)",
                    id, assetCode, vin, skuId, req.vehicleModel().trim(), req.variantName().trim(), req.colorway().trim(),
                    motor, battery, charger, whId, req.locationLabel(), whId,
                    whName, ownershipType, ownerParty, qualityStatus, inventoryStatus, req.acquisitionRef(), now, now
            );
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("Duplicate VIN, asset code, or component serial detected");
        }

        insertComponent(t, id, "MOTOR", motor, "Initial factory motor fitment", actorId, now);
        insertComponent(t, id, "BATTERY", battery, "Initial factory battery fitment", actorId, now);
        if (charger != null) {
            insertComponent(t, id, "CHARGER", charger, "Initial factory charger allocation", actorId, now);
        }

        insertHistory(t, id, "REGISTERED", null, whId, null, inventoryStatus, null, qualityStatus,
                null, whName, req.acquisitionRef(), "Registered serialized vehicle unit " + vin + " (QC pending)", actorId, now);

        applyStockDeltas(t, whId, skuId, 1, 0, 0, 1, 0, "OPENING", "SERIALIZED_VEHICLE", assetCode,
                "Serialized vehicle received (QC pending): " + vin, actorId, demo, now);

        recordAudit(demo, actorId, "VEHICLE_UNIT_REGISTERED", "SERIALIZED_VEHICLE", id.toString(),
                "Registered " + vin + " at " + whCode + " (" + inventoryStatus + ")");
        return getDetail(id, demo).unit();
    }

    @Transactional
    public SerializedVehicleDtos.VehicleUnitView assignWarehouse(
            UUID id,
            SerializedVehicleDtos.AssignWarehouseRequest req,
            UUID actorId,
            boolean demo
    ) {
        return transferVehicle(id, new SerializedVehicleDtos.TransferVehicleRequest(
                req.warehouseCode(), req.locationLabel(), "WAREHOUSE", null, null, req.notes()
        ), actorId, demo);
    }

    @Transactional
    public SerializedVehicleDtos.VehicleUnitView transferVehicle(
            UUID id,
            SerializedVehicleDtos.TransferVehicleRequest req,
            UUID actorId,
            boolean demo
    ) {
        SchemaTables t = tables(demo);
        SerializedVehicleDtos.VehicleUnitView current = lockAndLoadUnit(t, id);

        if (req.custodianType() != null && !req.custodianType().isBlank()
                && !"WAREHOUSE".equalsIgnoreCase(req.custodianType().trim())) {
            throw new BadRequestException("Phase 57.1 supports WAREHOUSE custody only for internal warehouse transfers");
        }

        if ("AVAILABLE".equals(current.inventoryStatus()) && !"PASSED".equals(current.qualityStatus())) {
            throw new BadRequestException("AVAILABLE unit must have PASSED quality status before warehouse transfer");
        }
        int[] bucket = bucketDeltasForStatus(current.inventoryStatus());

        String targetCode = req.targetWarehouseCode().trim().toUpperCase(Locale.ROOT);
        var targetWh = jdbc.query(
                "SELECT id, name FROM " + t.warehouses + " WHERE UPPER(code) = ? AND active = TRUE",
                (rs, i) -> new Object[]{UUID.fromString(rs.getString("id")), rs.getString("name")},
                targetCode
        ).stream().findFirst().orElseThrow(() -> new BadRequestException("Active target warehouse not found: " + targetCode));

        UUID targetWhId = (UUID) targetWh[0];
        String targetWhName = (String) targetWh[1];
        if (targetWhId.equals(current.warehouseId())) {
            throw new BadRequestException("Target warehouse must differ from current warehouse");
        }

        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update(
                "UPDATE " + t.vehicles + " SET warehouse_id = ?, location_label = ?, custodian_type = 'WAREHOUSE', custodian_id = ?, " +
                "custodian_name = ?, version = version + 1, updated_at = ? WHERE id = ?",
                targetWhId, req.locationLabel(), targetWhId, targetWhName, now, id
        );

        applyStockDeltas(t, current.warehouseId(), current.skuId(),
                -bucket[0], -bucket[1], -bucket[2], -bucket[3], -bucket[4],
                "TRANSFER_OUT", "SERIALIZED_VEHICLE", current.assetCode(),
                "Transferred " + current.vin() + " (" + current.inventoryStatus() + ") to " + targetCode, actorId, demo, now);
        applyStockDeltas(t, targetWhId, current.skuId(),
                bucket[0], bucket[1], bucket[2], bucket[3], bucket[4],
                "TRANSFER_IN", "SERIALIZED_VEHICLE", current.assetCode(),
                "Received " + current.vin() + " (" + current.inventoryStatus() + ") from " + current.warehouseCode(), actorId, demo, now);

        insertHistory(t, id, "TRANSFERRED", current.warehouseId(), targetWhId, current.inventoryStatus(),
                current.inventoryStatus(), current.qualityStatus(), current.qualityStatus(),
                current.custodianName(), targetWhName, req.referenceCode(), req.notes().trim(), actorId, now);

        recordAudit(demo, actorId, "VEHICLE_UNIT_TRANSFERRED", "SERIALIZED_VEHICLE", id.toString(),
                "Transferred " + current.vin() + " to " + targetCode);
        return getDetail(id, demo).unit();
    }

    @Transactional
    public SerializedVehicleDtos.VehicleUnitView applyQualityAction(
            UUID id,
            SerializedVehicleDtos.QualityActionRequest req,
            UUID actorId,
            boolean demo
    ) {
        SchemaTables t = tables(demo);
        SerializedVehicleDtos.VehicleUnitView current = lockAndLoadUnit(t, id);
        String action = req.action().trim().toUpperCase(Locale.ROOT);
        Timestamp now = Timestamp.from(Instant.now());

        String nextQuality;
        String nextStatus;
        String eventType;
        int dQcHold = 0;
        int dDamaged = 0;
        int dDemo = 0;

        boolean wasQcHoldBucket = QC_BUCKET_STATUSES.contains(current.inventoryStatus());
        boolean wasDamagedBucket = Set.of("DAMAGED", "SERVICE_HOLD").contains(current.inventoryStatus());

        if ("HOLD".equals(action)) {
            if (Set.of("SOLD", "DELIVERED", "RETIRED", "RESERVED", "ALLOCATED").contains(current.inventoryStatus())) {
                throw new BadRequestException("Cannot place QC hold on " + current.inventoryStatus() + " unit");
            }
            nextQuality = "HOLD";
            nextStatus = "QC_HOLD";
            eventType = "QC_HOLD";
            dQcHold = wasQcHoldBucket ? 0 : 1;
            dDamaged = wasDamagedBucket ? -1 : 0;
            dDemo = "DEMO".equals(current.inventoryStatus()) ? -1 : 0;
        } else if ("FAIL".equals(action)) {
            if (Set.of("SOLD", "DELIVERED", "RETIRED", "RESERVED", "ALLOCATED").contains(current.inventoryStatus())) {
                throw new BadRequestException("Cannot fail QC on " + current.inventoryStatus() + " unit"
                        + (Set.of("RESERVED", "ALLOCATED").contains(current.inventoryStatus()) ? "; release reservation to AVAILABLE first" : ""));
            }
            nextQuality = "FAILED";
            nextStatus = "DAMAGED";
            eventType = "QC_FAILED";
            dQcHold = wasQcHoldBucket ? -1 : 0;
            dDemo = "DEMO".equals(current.inventoryStatus()) ? -1 : 0;
            dDamaged = wasDamagedBucket ? 0 : 1;
        } else if ("RELEASE".equals(action)) {
            if ("FAILED".equals(current.qualityStatus())) {
                throw new BadRequestException("FAILED quality unit cannot be released directly to AVAILABLE; re-inspect via QC_PENDING first");
            }
            if (!wasQcHoldBucket || (!"HOLD".equals(current.qualityStatus()) && !"PENDING".equals(current.qualityStatus()))) {
                throw new BadRequestException("Unit must be in a QC bucket (RECEIVED/QC_PENDING/QC_HOLD/RETURNED) with HOLD or PENDING quality state");
            }
            nextQuality = "PASSED";
            nextStatus = "AVAILABLE";
            eventType = "QC_RELEASED";
            dQcHold = -1;
        } else {
            throw new BadRequestException("Quality action must be HOLD, RELEASE, or FAIL");
        }

        jdbc.update(
                "UPDATE " + t.vehicles + " SET quality_status = ?, inventory_status = ?, version = version + 1, updated_at = ? WHERE id = ?",
                nextQuality, nextStatus, now, id
        );

        if (dQcHold != 0 || dDamaged != 0 || dDemo != 0) {
            applyStockDeltas(t, current.warehouseId(), current.skuId(), 0, 0, dDamaged, dQcHold, dDemo,
                    "ADJUSTMENT", "SERIALIZED_VEHICLE", current.assetCode(),
                    eventType + ": " + req.reason().trim(), actorId, demo, now);
        }

        insertHistory(t, id, eventType, current.warehouseId(), current.warehouseId(), current.inventoryStatus(),
                nextStatus, current.qualityStatus(), nextQuality, current.custodianName(), current.custodianName(),
                null, req.reason().trim(), actorId, now);

        recordAudit(demo, actorId, "VEHICLE_UNIT_" + eventType, "SERIALIZED_VEHICLE", id.toString(),
                current.vin() + ": " + req.reason().trim());
        return getDetail(id, demo).unit();
    }

    @Transactional
    public SerializedVehicleDtos.VehicleUnitView transitionStatus(
            UUID id,
            SerializedVehicleDtos.TransitionStatusRequest req,
            UUID actorId,
            boolean demo
    ) {
        SchemaTables t = tables(demo);
        SerializedVehicleDtos.VehicleUnitView current = lockAndLoadUnit(t, id);
        String nextStatus = req.targetStatus().trim().toUpperCase(Locale.ROOT);

        if ((req.ownershipType() != null && !req.ownershipType().isBlank())
                || (req.ownerPartyName() != null && !req.ownerPartyName().isBlank())
                || (req.custodianType() != null && !req.custodianType().isBlank())
                || (req.custodianName() != null && !req.custodianName().isBlank())) {
            throw new BadRequestException("Ownership and custody cannot be modified via generic status transition");
        }
        if (Set.of("SOLD", "DELIVERED", "IN_TRANSIT", "DEALER_RECEIVED", "CUSTOMER_OWNED").contains(nextStatus)) {
            throw new BadRequestException("Direct manual transition to " + nextStatus
                    + " is disabled in Phase 57.1; use an authorized sales-order or delivery workflow");
        }

        Set<String> allowed = ALLOWED_TRANSITIONS.getOrDefault(current.inventoryStatus(), Set.of());
        if (!allowed.contains(nextStatus)) {
            throw new BadRequestException("Invalid or unsupported Phase 57.1 lifecycle transition: " + current.inventoryStatus() + " -> " + nextStatus);
        }
        if ("AVAILABLE".equals(nextStatus) && !"PASSED".equals(current.qualityStatus())) {
            throw new BadRequestException("Quality status must be PASSED before unit can become AVAILABLE");
        }

        Timestamp now = Timestamp.from(Instant.now());

        int dOnHand = 0, dReserved = 0, dDamaged = 0, dQcHold = 0, dDemo = 0;
        String movementType = "ADJUSTMENT";

        boolean wasQc = QC_BUCKET_STATUSES.contains(current.inventoryStatus());
        boolean wasRes = Set.of("RESERVED", "ALLOCATED").contains(current.inventoryStatus());
        boolean wasDmg = Set.of("DAMAGED", "SERVICE_HOLD").contains(current.inventoryStatus());
        boolean wasDemo = "DEMO".equals(current.inventoryStatus());

        if (Set.of("RESERVED", "ALLOCATED").contains(nextStatus) && !wasRes) {
            dReserved = 1;
            movementType = "RESERVED".equals(nextStatus) ? "RESERVATION" : "SALE_ALLOCATION";
        } else if ("AVAILABLE".equals(nextStatus)) {
            if (wasRes) dReserved = -1;
            if (wasDemo) dDemo = -1;
        } else if ("DEMO".equals(nextStatus) && !wasDemo) {
            dDemo = 1;
        } else if ("SOLD".equals(nextStatus)) {
            dOnHand = -1;
            if (wasRes) dReserved = -1;
            movementType = "SALE_ALLOCATION";
        } else if ("RETURNED".equals(nextStatus)) {
            dOnHand = 1;
            dQcHold = 1;
            movementType = "RETURN";
        } else if (Set.of("DAMAGED", "SERVICE_HOLD").contains(nextStatus) && !wasDmg) {
            if (wasQc) dQcHold = -1;
            if (wasRes) dReserved = -1;
            if (wasDemo) dDemo = -1;
            dDamaged = 1;
            movementType = "DAMAGED";
        } else if ("QC_PENDING".equals(nextStatus) && wasDmg) {
            dDamaged = -1;
            dQcHold = 1;
        } else if ("QC_HOLD".equals(nextStatus) && !wasQc) {
            if (wasRes) dReserved = -1;
            if (wasDmg) dDamaged = -1;
            if (wasDemo) dDemo = -1;
            dQcHold = 1;
        } else if ("RETIRED".equals(nextStatus)) {
            dOnHand = -1;
            if (wasQc) dQcHold = -1;
            if (wasRes) dReserved = -1;
            if (wasDmg) dDamaged = -1;
            if (wasDemo) dDemo = -1;
        }

        String nextQuality;
        if ("RETURNED".equals(nextStatus) || ("QC_PENDING".equals(nextStatus) && wasDmg)) {
            nextQuality = "PENDING";
        } else if ("QC_HOLD".equals(nextStatus)) {
            nextQuality = "HOLD";
        } else if ("DAMAGED".equals(nextStatus)) {
            nextQuality = "FAILED";
        } else if ("SERVICE_HOLD".equals(nextStatus)) {
            nextQuality = "FAILED".equals(current.qualityStatus()) ? "FAILED" : "HOLD";
        } else if ("AVAILABLE".equals(nextStatus)) {
            nextQuality = "PASSED";
        } else if ("RETIRED".equals(nextStatus)) {
            nextQuality = "PASSED".equals(current.qualityStatus()) ? "PASSED" : "FAILED";
        } else {
            nextQuality = current.qualityStatus();
        }

        jdbc.update(
                "UPDATE " + t.vehicles + " SET inventory_status = ?, quality_status = ?, " +
                "version = version + 1, updated_at = ? WHERE id = ?",
                nextStatus, nextQuality, now, id
        );

        if (dOnHand != 0 || dReserved != 0 || dDamaged != 0 || dQcHold != 0 || dDemo != 0) {
            applyStockDeltas(t, current.warehouseId(), current.skuId(), dOnHand, dReserved, dDamaged, dQcHold, dDemo,
                    movementType, "SERIALIZED_VEHICLE", current.assetCode(),
                    current.inventoryStatus() + " -> " + nextStatus + ": " + req.notes().trim(), actorId, demo, now);
        }

        insertHistory(t, id, "STATUS_CHANGED", current.warehouseId(), current.warehouseId(), current.inventoryStatus(),
                nextStatus, current.qualityStatus(), nextQuality, current.custodianName(), current.custodianName(),
                req.referenceCode(), req.notes().trim(), actorId, now);

        recordAudit(demo, actorId, "VEHICLE_UNIT_STATUS_CHANGED", "SERIALIZED_VEHICLE", id.toString(),
                current.vin() + " " + current.inventoryStatus() + " -> " + nextStatus);
        return getDetail(id, demo).unit();
    }

    @Transactional
    public SerializedVehicleDtos.VehicleUnitView swapComponent(
            UUID id,
            SerializedVehicleDtos.SwapComponentRequest req,
            UUID actorId,
            boolean demo
    ) {
        SchemaTables t = tables(demo);
        SerializedVehicleDtos.VehicleUnitView current = lockAndLoadUnit(t, id);
        String type = req.componentType().trim().toUpperCase(Locale.ROOT);
        String nextSerial = req.newSerialNumber().trim().toUpperCase(Locale.ROOT);
        if (!Set.of("MOTOR", "BATTERY", "CHARGER").contains(type)) {
            throw new BadRequestException("Unsupported componentType: " + type);
        }

        String oldSerial = switch (type) {
            case "MOTOR" -> current.motorSerial();
            case "BATTERY" -> current.batterySerial();
            default -> current.chargerSerial();
        };
        if (nextSerial.equals(oldSerial)) {
            throw new BadRequestException(type + " is already fitted with serial " + nextSerial);
        }

        String column = switch (type) {
            case "MOTOR" -> "motor_serial";
            case "BATTERY" -> "battery_serial";
            default -> "charger_serial";
        };
        Integer dup = jdbc.queryForObject(
                "SELECT COUNT(*) FROM " + t.vehicles + " WHERE " + column + " = ? AND id <> ?",
                Integer.class, nextSerial, id
        );
        if (dup != null && dup > 0) {
            throw new ConflictException(type + " serial already assigned to another unit: " + nextSerial);
        }

        Timestamp now = Timestamp.from(Instant.now());
        if (oldSerial != null && !oldSerial.isBlank()) {
            Timestamp prevAssignedAt = jdbc.query(
                    "SELECT assigned_at FROM " + t.componentsCurrent + " WHERE vehicle_unit_id = ? AND component_type = ?",
                    (rs, i) -> rs.getTimestamp("assigned_at"),
                    id, type
            ).stream().findFirst().orElse(Timestamp.from(current.createdAt()));

            jdbc.update(
                    "INSERT INTO " + t.components + " (id, vehicle_unit_id, component_type, serial_number, active, event_type, assigned_at, removed_at, reason, actor_user_id) " +
                    "VALUES (?, ?, ?, ?, FALSE, 'REMOVED', ?, ?, ?, ?)",
                    UUID.randomUUID(), id, type, oldSerial, prevAssignedAt, now, "REPLACED: " + req.reason().trim(), actorId
            );
        }

        jdbc.update(
                "INSERT INTO " + t.components + " (id, vehicle_unit_id, component_type, serial_number, active, event_type, assigned_at, removed_at, reason, actor_user_id) " +
                "VALUES (?, ?, ?, ?, TRUE, 'INSTALLED', ?, NULL, ?, ?)",
                UUID.randomUUID(), id, type, nextSerial, now, req.reason().trim(), actorId
        );

        int updatedCurrent = jdbc.update(
                "UPDATE " + t.componentsCurrent + " SET serial_number = ?, assigned_at = ?, reason = ?, actor_user_id = ? " +
                "WHERE vehicle_unit_id = ? AND component_type = ?",
                nextSerial, now, req.reason().trim(), actorId, id, type
        );
        if (updatedCurrent == 0) {
            jdbc.update(
                    "INSERT INTO " + t.componentsCurrent + " (vehicle_unit_id, component_type, serial_number, assigned_at, reason, actor_user_id) " +
                    "VALUES (?, ?, ?, ?, ?, ?)",
                    id, type, nextSerial, now, req.reason().trim(), actorId
            );
        }

        try {
            jdbc.update(
                    "UPDATE " + t.vehicles + " SET " + column + " = ?, version = version + 1, updated_at = ? WHERE id = ?",
                    nextSerial, now, id
            );
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException(type + " serial already assigned to another unit: " + nextSerial);
        }

        insertHistory(t, id, "COMPONENT_SWAPPED", current.warehouseId(), current.warehouseId(), current.inventoryStatus(),
                current.inventoryStatus(), current.qualityStatus(), current.qualityStatus(),
                current.custodianName(), current.custodianName(), nextSerial,
                type + " swapped to " + nextSerial + ": " + req.reason().trim(), actorId, now);

        recordAudit(demo, actorId, "VEHICLE_COMPONENT_SWAPPED", "SERIALIZED_VEHICLE", id.toString(),
                current.vin() + " " + type + " -> " + nextSerial);
        return getDetail(id, demo).unit();
    }

    @Transactional(readOnly = true)
    public SerializedVehicleDtos.VehicleReconciliationReport reconcile(boolean demo) {
        SchemaTables t = tables(demo);
        List<String> discrepancies = new ArrayList<>();

        long total = countQuery("SELECT COUNT(*) FROM " + t.vehicles);
        long available = countQuery("SELECT COUNT(*) FROM " + t.vehicles + " WHERE inventory_status = 'AVAILABLE' AND quality_status = 'PASSED'");
        long qcHold = countQuery("SELECT COUNT(*) FROM " + t.vehicles + " WHERE inventory_status IN ('RECEIVED', 'QC_PENDING', 'QC_HOLD', 'RETURNED')");
        long inTransit = 0L;
        long sold = countQuery("SELECT COUNT(*) FROM " + t.vehicles + " WHERE inventory_status IN ('SOLD', 'DELIVERED')");

        long inactiveWh = countQuery(
                "SELECT COUNT(*) FROM " + t.vehicles + " v LEFT JOIN " + t.warehouses + " w ON w.id = v.warehouse_id " +
                "WHERE v.inventory_status NOT IN ('SOLD', 'DELIVERED', 'RETIRED') AND (w.id IS NULL OR w.active = FALSE)"
        );
        if (inactiveWh > 0) {
            discrepancies.add(inactiveWh + " active vehicle(s) assigned to missing or inactive warehouse");
        }

        String skuActivePredicate = demo ? "" : "s.active = FALSE OR ";
        long invalidSku = countQuery(
                "SELECT COUNT(*) FROM " + t.vehicles + " v LEFT JOIN " + t.skus + " s ON s.id = v.sku_id " +
                "WHERE v.inventory_status NOT IN ('SOLD', 'DELIVERED', 'RETIRED') AND (s.id IS NULL OR " + skuActivePredicate + "s.serial_tracked = FALSE OR s.category <> 'VEHICLE')"
        );
        if (invalidSku > 0) {
            discrepancies.add(invalidSku + " active vehicle(s) linked to missing, inactive, or non-VEHICLE serial_tracked SKU");
        }

        long dupVin = countQuery("SELECT COUNT(*) FROM (SELECT vin FROM " + t.vehicles + " GROUP BY vin HAVING COUNT(*) > 1) d");
        long dupMotor = countQuery("SELECT COUNT(*) FROM (SELECT motor_serial FROM " + t.vehicles + " GROUP BY motor_serial HAVING COUNT(*) > 1) d");
        long dupBat = countQuery("SELECT COUNT(*) FROM (SELECT battery_serial FROM " + t.vehicles + " GROUP BY battery_serial HAVING COUNT(*) > 1) d");
        long dupChg = countQuery("SELECT COUNT(*) FROM (SELECT charger_serial FROM " + t.vehicles + " WHERE charger_serial IS NOT NULL GROUP BY charger_serial HAVING COUNT(*) > 1) d");
        if (dupVin + dupMotor + dupBat + dupChg > 0) {
            discrepancies.add("Duplicate serial groups detected (VIN=" + dupVin + ", Motor=" + dupMotor + ", Battery=" + dupBat + ", Charger=" + dupChg + ")");
        }

        long invalidState = countQuery(
                "SELECT COUNT(*) FROM " + t.vehicles + " WHERE (inventory_status = 'AVAILABLE' AND quality_status <> 'PASSED') " +
                "OR (inventory_status = 'QC_HOLD' AND quality_status <> 'HOLD') " +
                "OR (inventory_status = 'DAMAGED' AND quality_status = 'PASSED')"
        );
        if (invalidState > 0) {
            discrepancies.add(invalidState + " vehicle(s) have inconsistent inventory_status vs quality_status");
        }

        long componentMismatch = countQuery(
                "SELECT COUNT(*) FROM " + t.vehicles + " v " +
                "LEFT JOIN " + t.componentsCurrent + " cm ON cm.vehicle_unit_id = v.id AND cm.component_type = 'MOTOR' " +
                "LEFT JOIN " + t.componentsCurrent + " cb ON cb.vehicle_unit_id = v.id AND cb.component_type = 'BATTERY' " +
                "WHERE cm.serial_number IS NULL OR cm.serial_number <> v.motor_serial " +
                "OR cb.serial_number IS NULL OR cb.serial_number <> v.battery_serial"
        );
        if (componentMismatch > 0) {
            discrepancies.add(componentMismatch + " vehicle(s) have missing or mismatched current motor/battery component assignment");
        }

        List<SerializedVehicleDtos.VehicleReconciliationRow> rows = jdbc.query(
                "SELECT w.code AS warehouse_code, s.sku_code, " +
                "COALESCE(b.on_hand_qty, 0) AS bal_on_hand, COALESCE(b.qc_hold_qty, 0) AS bal_qc, " +
                "COALESCE(b.reserved_qty, 0) AS bal_res, COALESCE(b.damaged_qty, 0) AS bal_dmg, COALESCE(b.demo_qty, 0) AS bal_demo, " +
                "(SELECT COUNT(*) FROM " + t.vehicles + " v WHERE v.warehouse_id = p.wh_id AND v.sku_id = p.sku_id AND v.inventory_status NOT IN ('SOLD', 'DELIVERED', 'RETIRED')) AS sv_on_hand, " +
                "(SELECT COUNT(*) FROM " + t.vehicles + " v WHERE v.warehouse_id = p.wh_id AND v.sku_id = p.sku_id AND v.inventory_status IN ('RECEIVED', 'QC_PENDING', 'QC_HOLD', 'RETURNED')) AS sv_qc, " +
                "(SELECT COUNT(*) FROM " + t.vehicles + " v WHERE v.warehouse_id = p.wh_id AND v.sku_id = p.sku_id AND v.inventory_status IN ('RESERVED', 'ALLOCATED')) AS sv_res, " +
                "(SELECT COUNT(*) FROM " + t.vehicles + " v WHERE v.warehouse_id = p.wh_id AND v.sku_id = p.sku_id AND v.inventory_status IN ('DAMAGED', 'SERVICE_HOLD')) AS sv_dmg, " +
                "(SELECT COUNT(*) FROM " + t.vehicles + " v WHERE v.warehouse_id = p.wh_id AND v.sku_id = p.sku_id AND v.inventory_status = 'DEMO') AS sv_demo " +
                "FROM (" +
                "  SELECT warehouse_id AS wh_id, sku_id FROM " + t.balances + " " +
                "  UNION " +
                "  SELECT warehouse_id AS wh_id, sku_id FROM " + t.vehicles +
                ") p " +
                "JOIN " + t.warehouses + " w ON w.id = p.wh_id " +
                "JOIN " + t.skus + " s ON s.id = p.sku_id " +
                "LEFT JOIN " + t.balances + " b ON b.warehouse_id = p.wh_id AND b.sku_id = p.sku_id " +
                "WHERE s.serial_tracked = TRUE " +
                "AND EXISTS (SELECT 1 FROM " + t.vehicles + " sv WHERE sv.sku_id = p.sku_id) " +
                "ORDER BY w.code, s.sku_code",
                (rs, i) -> {
                    int bOn = rs.getInt("bal_on_hand");
                    long sOn = rs.getLong("sv_on_hand");
                    int bQc = rs.getInt("bal_qc");
                    long sQc = rs.getLong("sv_qc");
                    int bRes = rs.getInt("bal_res");
                    long sRes = rs.getLong("sv_res");
                    int bDmg = rs.getInt("bal_dmg");
                    long sDmg = rs.getLong("sv_dmg");
                    int bDemo = rs.getInt("bal_demo");
                    long sDemo = rs.getLong("sv_demo");
                    boolean ok = (bOn == sOn) && (bQc == sQc) && (bRes == sRes) && (bDmg == sDmg) && (bDemo == sDemo);
                    if (!ok) {
                        discrepancies.add(rs.getString("warehouse_code") + "/" + rs.getString("sku_code")
                                + ": balance(onHand=" + bOn + ",qc=" + bQc + ",res=" + bRes + ",dmg=" + bDmg + ",demo=" + bDemo
                                + ") != serialized(onHand=" + sOn + ",qc=" + sQc + ",res=" + sRes + ",dmg=" + sDmg + ",demo=" + sDemo + ")");
                    }
                    return new SerializedVehicleDtos.VehicleReconciliationRow(
                            rs.getString("warehouse_code"), rs.getString("sku_code"),
                            bOn, sOn, bQc, sQc, bRes, sRes, bDmg, sDmg, bDemo, sDemo, ok
                    );
                }
        );

        boolean rowsBalanced = discrepancies.isEmpty() && rows.stream().allMatch(SerializedVehicleDtos.VehicleReconciliationRow::matched);
        List<ErpDtos.ReconciliationCheck> checks = List.of(
                new ErpDtos.ReconciliationCheck("VIN & Component Serial Uniqueness", (dupVin + dupMotor + dupBat + dupChg) == 0,
                        "Duplicates: VIN=" + dupVin + ", Motor=" + dupMotor + ", Battery=" + dupBat + ", Charger=" + dupChg),
                new ErpDtos.ReconciliationCheck("Active Warehouse & SKU Integrity", (inactiveWh + invalidSku) == 0,
                        "Inactive/missing WH=" + inactiveWh + ", Invalid SKU=" + invalidSku),
                new ErpDtos.ReconciliationCheck("Authoritative Component Assignment Integrity", componentMismatch == 0,
                        "Mismatched/missing current motor/battery=" + componentMismatch),
                new ErpDtos.ReconciliationCheck("Quality/Inventory State Consistency", invalidState == 0,
                        "Invalid state combinations=" + invalidState),
                new ErpDtos.ReconciliationCheck("Bidirectional Serialized vs Aggregate Stock Ledger", rowsBalanced,
                        rows.size() + " warehouse/SKU pair(s) checked, discrepancies=" + discrepancies.size())
        );

        return new SerializedVehicleDtos.VehicleReconciliationReport(
                discrepancies.isEmpty() && checks.stream().allMatch(ErpDtos.ReconciliationCheck::passed),
                new SerializedVehicleDtos.VehicleOverviewSummary(total, available, qcHold, inTransit, sold),
                rows,
                checks,
                discrepancies
        );
    }

    private void assertUniqueSerials(SchemaTables t, String assetCode, String vin, String motor, String battery, String charger) {
        if (countQuery("SELECT COUNT(*) FROM " + t.vehicles + " WHERE asset_code = ?", assetCode) > 0) {
            throw new ConflictException("Duplicate asset code: " + assetCode);
        }
        if (countQuery("SELECT COUNT(*) FROM " + t.vehicles + " WHERE vin = ?", vin) > 0) {
            throw new ConflictException("Duplicate VIN: " + vin);
        }
        if (countQuery("SELECT COUNT(*) FROM " + t.vehicles + " WHERE motor_serial = ?", motor) > 0) {
            throw new ConflictException("Duplicate motor serial: " + motor);
        }
        if (countQuery("SELECT COUNT(*) FROM " + t.vehicles + " WHERE battery_serial = ?", battery) > 0) {
            throw new ConflictException("Duplicate battery serial: " + battery);
        }
        if (charger != null && countQuery("SELECT COUNT(*) FROM " + t.vehicles + " WHERE charger_serial = ?", charger) > 0) {
            throw new ConflictException("Duplicate charger serial: " + charger);
        }
    }

    private SerializedVehicleDtos.VehicleUnitView lockAndLoadUnit(SchemaTables t, UUID id) {
        jdbc.query("SELECT id FROM " + t.vehicles + " WHERE id = ? FOR UPDATE", (rs, i) -> rs.getString("id"), id)
                .stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Vehicle unit not found"));
        return getDetail(id, t == DEMO_TABLES).unit();
    }

    private void applyStockDeltas(
            SchemaTables t, UUID whId, UUID skuId,
            int dOnHand, int dReserved, int dDamaged, int dQcHold, int dDemo,
            String movementType, String refType, String refId, String reason,
            UUID actorId, boolean demo, Timestamp now
    ) {
        if (demo) {
            jdbc.update(
                    "INSERT INTO demo_workspace.demo_stock_balances (id, warehouse_id, sku_id, on_hand_qty, reserved_qty, damaged_qty, qc_hold_qty, demo_qty, updated_at) " +
                    "SELECT ?, ?, ?, 0, 0, 0, 0, 0, ? WHERE NOT EXISTS (SELECT 1 FROM demo_workspace.demo_stock_balances WHERE warehouse_id = ? AND sku_id = ?)",
                    UUID.randomUUID(), whId, skuId, now, whId, skuId
            );
        } else {
            jdbc.update(
                    "INSERT INTO warehouse_stock_balances (id, warehouse_id, sku_id, on_hand_qty, reserved_qty, damaged_qty, qc_hold_qty, demo_qty, version, updated_at) " +
                    "SELECT ?, ?, ?, 0, 0, 0, 0, 0, 0, ? WHERE NOT EXISTS (SELECT 1 FROM warehouse_stock_balances WHERE warehouse_id = ? AND sku_id = ?)",
                    UUID.randomUUID(), whId, skuId, now, whId, skuId
            );
        }

        Map<String, Object> bal = jdbc.queryForMap(
                "SELECT id, on_hand_qty, reserved_qty, damaged_qty, qc_hold_qty, demo_qty FROM " + t.balances +
                " WHERE warehouse_id = ? AND sku_id = ? FOR UPDATE",
                whId, skuId
        );
        int nextOn = ((Number) bal.get("on_hand_qty")).intValue() + dOnHand;
        int nextRes = ((Number) bal.get("reserved_qty")).intValue() + dReserved;
        int nextDmg = ((Number) bal.get("damaged_qty")).intValue() + dDamaged;
        int nextQc = ((Number) bal.get("qc_hold_qty")).intValue() + dQcHold;
        int nextDemo = ((Number) bal.get("demo_qty")).intValue() + dDemo;

        if (nextOn < 0 || nextRes < 0 || nextDmg < 0 || nextQc < 0 || nextDemo < 0) {
            throw new ConflictException("Insufficient stock balance for operation");
        }
        if (nextRes + nextDmg + nextQc + nextDemo > nextOn) {
            throw new ConflictException("Reserved + damaged + QC hold + demo exceeds on-hand balance");
        }

        jdbc.update(
                "UPDATE " + t.balances + " SET on_hand_qty = ?, reserved_qty = ?, damaged_qty = ?, qc_hold_qty = ?, demo_qty = ?, updated_at = ? WHERE id = ?",
                nextOn, nextRes, nextDmg, nextQc, nextDemo, now, bal.get("id")
        );

        if (demo) {
            String whCode = jdbc.queryForObject("SELECT code FROM demo_workspace.demo_warehouses WHERE id = ?", String.class, whId);
            String skuCode = jdbc.queryForObject("SELECT sku_code FROM demo_workspace.demo_skus WHERE id = ?", String.class, skuId);
            jdbc.update(
                    "INSERT INTO demo_workspace.demo_stock_movements (id, warehouse_code, sku_code, movement_type, delta_on_hand, delta_reserved, delta_damaged, delta_qc_hold, delta_demo_qty, reason, actor_id, created_at) " +
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    UUID.randomUUID(), whCode, skuCode, movementType, dOnHand, dReserved, dDamaged, dQcHold, dDemo, reason, actorId, now
            );
        } else {
            String moveNo = "MOV-SV-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
            jdbc.update(
                    "INSERT INTO warehouse_stock_movements (id, movement_number, warehouse_id, sku_id, movement_type, delta_on_hand, delta_reserved, delta_damaged, delta_qc_hold, delta_demo_qty, unit_cost_paise, reference_type, reference_id, reason, approval_status, actor_user_id, created_at) " +
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 'APPROVED', ?, ?)",
                    UUID.randomUUID(), moveNo, whId, skuId, movementType, dOnHand, dReserved, dDamaged, dQcHold, dDemo, refType, refId, reason, actorId, now
            );
        }
    }

    private int[] bucketDeltasForStatus(String status) {
        return switch (status) {
            case "AVAILABLE" -> new int[]{1, 0, 0, 0, 0};
            case "RESERVED", "ALLOCATED" -> new int[]{1, 1, 0, 0, 0};
            case "RECEIVED", "QC_PENDING", "QC_HOLD", "RETURNED" -> new int[]{1, 0, 0, 1, 0};
            case "DAMAGED", "SERVICE_HOLD" -> new int[]{1, 0, 1, 0, 0};
            case "DEMO" -> new int[]{1, 0, 0, 0, 1};
            default -> throw new BadRequestException("Warehouse transfer is not supported for unit in status: " + status);
        };
    }

    private void insertComponent(SchemaTables t, UUID unitId, String type, String serial, String reason, UUID actorId, Timestamp now) {
        jdbc.update(
                "INSERT INTO " + t.componentsCurrent + " (vehicle_unit_id, component_type, serial_number, assigned_at, reason, actor_user_id) " +
                "VALUES (?, ?, ?, ?, ?, ?)",
                unitId, type, serial, now, reason, actorId
        );
        jdbc.update(
                "INSERT INTO " + t.components + " (id, vehicle_unit_id, component_type, serial_number, active, event_type, assigned_at, reason, actor_user_id) " +
                "VALUES (?, ?, ?, ?, TRUE, 'INSTALLED', ?, ?, ?)",
                UUID.randomUUID(), unitId, type, serial, now, reason, actorId
        );
    }

    private void insertHistory(
            SchemaTables t, UUID unitId, String eventType,
            UUID fromWh, UUID toWh, String fromStatus, String toStatus,
            String fromQual, String toQual, String fromCust, String toCust,
            String refCode, String notes, UUID actorId, Timestamp now
    ) {
        jdbc.update(
                "INSERT INTO " + t.history + " (id, vehicle_unit_id, event_type, from_warehouse_id, to_warehouse_id, " +
                "from_status, to_status, from_quality_status, to_quality_status, from_custodian, to_custodian, reference_code, notes, actor_user_id, created_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                UUID.randomUUID(), unitId, eventType, fromWh, toWh, fromStatus, toStatus, fromQual, toQual,
                fromCust, toCust, refCode, notes, actorId, now
        );
    }

    private void recordAudit(boolean demo, UUID actorId, String action, String entityType, String entityId, String summary) {
        if (demo) {
            jdbc.update(
                    "INSERT INTO demo_workspace.demo_audit_logs (id, actor_id, action, entity_type, entity_id, summary, created_at) " +
                    "VALUES (?, ?, ?, ?, ?, ?, NOW())",
                    UUID.randomUUID(), actorId, action, entityType, entityId, "[DEMO] " + summary
            );
        } else {
            auditService.log(actorId, action, entityType, entityId, summary);
        }
    }

    private String normalizeOrDefault(String raw, String fallback, Set<String> allowed, String field) {
        if (raw == null || raw.isBlank()) return fallback;
        String val = raw.trim().toUpperCase(Locale.ROOT);
        if (!allowed.contains(val)) {
            throw new BadRequestException("Unsupported " + field + ": " + val);
        }
        return val;
    }

    private long countQuery(String sql, Object... args) {
        Long c = jdbc.queryForObject(sql, Long.class, args);
        return c != null ? c : 0L;
    }

    private SerializedVehicleDtos.VehicleUnitView mapUnit(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
        return new SerializedVehicleDtos.VehicleUnitView(
                UUID.fromString(rs.getString("id")),
                rs.getString("asset_code"),
                rs.getString("vin"),
                rs.getString("sku_id") == null ? null : UUID.fromString(rs.getString("sku_id")),
                rs.getString("sku_code"),
                rs.getString("vehicle_model"),
                rs.getString("variant_name"),
                rs.getString("colorway"),
                rs.getString("motor_serial"),
                rs.getString("battery_serial"),
                rs.getString("charger_serial"),
                rs.getString("warehouse_id") == null ? null : UUID.fromString(rs.getString("warehouse_id")),
                rs.getString("warehouse_code"),
                rs.getString("warehouse_name"),
                rs.getString("location_label"),
                rs.getString("custodian_type"),
                rs.getString("custodian_id") == null ? null : UUID.fromString(rs.getString("custodian_id")),
                rs.getString("custodian_name"),
                rs.getString("ownership_type"),
                rs.getString("owner_party_name"),
                rs.getString("quality_status"),
                rs.getString("inventory_status"),
                rs.getString("acquisition_ref"),
                rs.getLong("version"),
                rs.getTimestamp("created_at").toInstant(),
                rs.getTimestamp("updated_at").toInstant()
        );
    }
}
