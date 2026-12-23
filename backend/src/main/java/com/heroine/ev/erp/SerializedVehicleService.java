package com.heroine.ev.erp;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.common.response.PageResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

@Service
public class SerializedVehicleService {

    private static final Set<String> CUSTODIAN_TYPES = Set.of(
            "WAREHOUSE", "DISTRIBUTOR", "DEALER", "CUSTOMER", "SERVICE_CENTER"
    );
    private static final Set<String> OWNERSHIP_TYPES = Set.of(
            "COMPANY_OWNED", "DISTRIBUTOR_HELD", "DEALER_HELD", "CONSIGNMENT", "CUSTOMER_OWNED"
    );
    private static final Set<String> QUALITY_STATUSES = Set.of("PENDING", "PASSED", "HOLD", "FAILED");

    private static final Map<String, Set<String>> ALLOWED_TRANSITIONS = Map.ofEntries(
            Map.entry("RECEIVED", Set.of("QC_PENDING", "QC_HOLD", "AVAILABLE", "DAMAGED")),
            Map.entry("QC_PENDING", Set.of("AVAILABLE", "QC_HOLD", "DAMAGED")),
            Map.entry("QC_HOLD", Set.of("AVAILABLE", "QC_PENDING", "DAMAGED", "RETIRED")),
            Map.entry("AVAILABLE", Set.of("RESERVED", "ALLOCATED", "IN_TRANSIT", "DEMO", "QC_HOLD", "DAMAGED", "SERVICE_HOLD", "RETIRED")),
            Map.entry("RESERVED", Set.of("ALLOCATED", "AVAILABLE", "SOLD", "RETIRED")),
            Map.entry("ALLOCATED", Set.of("IN_TRANSIT", "DEALER_RECEIVED", "SOLD", "DELIVERED", "AVAILABLE")),
            Map.entry("IN_TRANSIT", Set.of("DEALER_RECEIVED", "AVAILABLE", "DAMAGED", "RETURNED")),
            Map.entry("DEALER_RECEIVED", Set.of("AVAILABLE", "DEMO", "RESERVED", "SOLD", "RETURNED", "SERVICE_HOLD")),
            Map.entry("DEMO", Set.of("AVAILABLE", "SOLD", "SERVICE_HOLD", "RETIRED")),
            Map.entry("SOLD", Set.of("DELIVERED", "RETURNED")),
            Map.entry("DELIVERED", Set.of("RETURNED", "SERVICE_HOLD")),
            Map.entry("RETURNED", Set.of("QC_PENDING", "QC_HOLD", "AVAILABLE", "DAMAGED", "RETIRED")),
            Map.entry("DAMAGED", Set.of("SERVICE_HOLD", "QC_PENDING", "RETIRED")),
            Map.entry("SERVICE_HOLD", Set.of("AVAILABLE", "QC_PENDING", "DAMAGED", "RETIRED")),
            Map.entry("RETIRED", Set.of())
    );

    private record SchemaTables(
            String vehicles,
            String components,
            String history,
            String warehouses,
            String skus,
            String balances,
            String movements
    ) {}

    private static final SchemaTables PROD_TABLES = new SchemaTables(
            "serialized_vehicles",
            "serialized_vehicle_components",
            "serialized_vehicle_history",
            "warehouses",
            "sku_catalog",
            "warehouse_stock_balances",
            "warehouse_stock_movements"
    );

    private static final SchemaTables DEMO_TABLES = new SchemaTables(
            "demo_workspace.demo_serialized_vehicles",
            "demo_workspace.demo_serialized_vehicle_components",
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
        StringBuilder sql = new StringBuilder(
                "SELECT v.*, w.code AS warehouse_code, w.name AS warehouse_name, s.sku_code AS sku_code " +
                "FROM " + t.vehicles + " v " +
                "LEFT JOIN " + t.warehouses + " w ON w.id = v.warehouse_id " +
                "LEFT JOIN " + t.skus + " s ON s.id = v.sku_id WHERE 1=1 "
        );
        List<Object> params = new ArrayList<>();

        if (q != null && !q.isBlank()) {
            String like = "%" + q.trim().toUpperCase(Locale.ROOT) + "%";
            sql.append("AND (UPPER(v.vin) LIKE ? OR UPPER(v.asset_code) LIKE ? OR UPPER(v.motor_serial) LIKE ? OR UPPER(v.battery_serial) LIKE ? OR UPPER(COALESCE(v.charger_serial, '')) LIKE ?) ");
            params.addAll(List.of(like, like, like, like, like));
        }
        if (warehouseCode != null && !warehouseCode.isBlank()) {
            sql.append("AND UPPER(w.code) = ? ");
            params.add(warehouseCode.trim().toUpperCase(Locale.ROOT));
        }
        if (model != null && !model.isBlank()) {
            sql.append("AND UPPER(v.vehicle_model) LIKE ? ");
            params.add("%" + model.trim().toUpperCase(Locale.ROOT) + "%");
        }
        if (inventoryStatus != null && !inventoryStatus.isBlank()) {
            sql.append("AND v.inventory_status = ? ");
            params.add(inventoryStatus.trim().toUpperCase(Locale.ROOT));
        }
        if (qualityStatus != null && !qualityStatus.isBlank()) {
            sql.append("AND v.quality_status = ? ");
            params.add(qualityStatus.trim().toUpperCase(Locale.ROOT));
        }
        sql.append("ORDER BY v.created_at DESC");

        List<SerializedVehicleDtos.VehicleUnitView> all = jdbc.query(sql.toString(), this::mapUnit, params.toArray());
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        int start = Math.min(safePage * safeSize, all.size());
        int end = Math.min(start + safeSize, all.size());
        int totalPages = Math.max(1, (int) Math.ceil((double) all.size() / safeSize));
        return new PageResponse<>(all.subList(start, end), safePage, safeSize, all.size(), totalPages);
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

        List<SerializedVehicleDtos.ComponentHistoryView> components = jdbc.query(
                "SELECT * FROM " + t.components + " WHERE vehicle_unit_id = ? ORDER BY assigned_at DESC",
                (rs, i) -> new SerializedVehicleDtos.ComponentHistoryView(
                        UUID.fromString(rs.getString("id")),
                        UUID.fromString(rs.getString("vehicle_unit_id")),
                        rs.getString("component_type"),
                        rs.getString("serial_number"),
                        rs.getBoolean("active"),
                        rs.getTimestamp("assigned_at").toInstant(),
                        rs.getTimestamp("removed_at") == null ? null : rs.getTimestamp("removed_at").toInstant(),
                        rs.getString("reason"),
                        rs.getString("actor_user_id") == null ? null : UUID.fromString(rs.getString("actor_user_id"))
                ),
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

        assertUniqueSerials(t, vin, motor, battery, charger);

        String whCode = req.warehouseCode().trim().toUpperCase(Locale.ROOT);
        var whRow = jdbc.query(
                "SELECT id, name FROM " + t.warehouses + " WHERE UPPER(code) = ?",
                (rs, i) -> new Object[]{UUID.fromString(rs.getString("id")), rs.getString("name")},
                whCode
        ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Warehouse not found: " + whCode));
        UUID whId = (UUID) whRow[0];
        String whName = (String) whRow[1];

        UUID skuId = null;
        if (req.skuCode() != null && !req.skuCode().isBlank()) {
            skuId = jdbc.query(
                    "SELECT id FROM " + t.skus + " WHERE UPPER(sku_code) = ?",
                    (rs, i) -> UUID.fromString(rs.getString("id")),
                    req.skuCode().trim().toUpperCase(Locale.ROOT)
            ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("SKU not found: " + req.skuCode()));
        }

        String custodianType = normalizeOrDefault(req.custodianType(), "WAREHOUSE", CUSTODIAN_TYPES, "custodianType");
        String ownershipType = normalizeOrDefault(req.ownershipType(), "COMPANY_OWNED", OWNERSHIP_TYPES, "ownershipType");
        String qualityStatus = normalizeOrDefault(req.qualityStatus(), "PASSED", QUALITY_STATUSES, "qualityStatus");
        String inventoryStatus = (req.inventoryStatus() == null || req.inventoryStatus().isBlank())
                ? ("HOLD".equals(qualityStatus) ? "QC_HOLD" : "AVAILABLE")
                : req.inventoryStatus().trim().toUpperCase(Locale.ROOT);
        if (!ALLOWED_TRANSITIONS.containsKey(inventoryStatus)) {
            throw new BadRequestException("Unsupported inventoryStatus: " + inventoryStatus);
        }

        String assetCode = (req.assetCode() == null || req.assetCode().isBlank())
                ? (demo ? "DEMO-AST-" : "HRN-AST-") + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT)
                : req.assetCode().trim().toUpperCase(Locale.ROOT);
        Integer assetExists = jdbc.queryForObject("SELECT COUNT(*) FROM " + t.vehicles + " WHERE asset_code = ?", Integer.class, assetCode);
        if (assetExists != null && assetExists > 0) {
            throw new ConflictException("Asset code already exists: " + assetCode);
        }

        UUID id = UUID.randomUUID();
        Timestamp now = Timestamp.from(Instant.now());
        String custodianName = (req.custodianName() == null || req.custodianName().isBlank()) ? whName : req.custodianName().trim();
        String ownerParty = (req.ownerPartyName() == null || req.ownerPartyName().isBlank())
                ? (demo ? "DEMO HEROINE-EV" : "HEROINE-EV") : req.ownerPartyName().trim();

        jdbc.update(
                "INSERT INTO " + t.vehicles + " (id, asset_code, vin, sku_id, vehicle_model, variant_name, colorway, " +
                "motor_serial, battery_serial, charger_serial, warehouse_id, location_label, custodian_type, custodian_id, " +
                "custodian_name, ownership_type, owner_party_name, quality_status, inventory_status, acquisition_ref, version, created_at, updated_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)",
                id, assetCode, vin, skuId, req.vehicleModel().trim(), req.variantName().trim(), req.colorway().trim(),
                motor, battery, charger, whId, req.locationLabel(), custodianType, whId,
                custodianName, ownershipType, ownerParty, qualityStatus, inventoryStatus, req.acquisitionRef(), now, now
        );

        insertComponent(t, id, "MOTOR", motor, "Initial factory motor fitment", actorId, now);
        insertComponent(t, id, "BATTERY", battery, "Initial factory battery fitment", actorId, now);
        if (charger != null) {
            insertComponent(t, id, "CHARGER", charger, "Initial factory charger allocation", actorId, now);
        }

        insertHistory(t, id, "REGISTERED", null, whId, null, inventoryStatus, null, qualityStatus,
                null, custodianName, req.acquisitionRef(), "Registered serialized vehicle unit " + vin, actorId, now);

        if (skuId != null) {
            adjustAggregateStock(t, whId, skuId, 1, "OPENING", "SERIALIZED_VEHICLE", assetCode,
                    "Serialized vehicle received: " + vin, actorId, demo, now);
        }

        recordAudit(demo, actorId, "VEHICLE_UNIT_REGISTERED", "SERIALIZED_VEHICLE", id.toString(),
                "Registered " + vin + " at " + whCode);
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

        if (Set.of("SOLD", "DELIVERED", "RETIRED", "QC_HOLD", "DAMAGED", "SERVICE_HOLD").contains(current.inventoryStatus())) {
            throw new BadRequestException("Cannot transfer vehicle in status " + current.inventoryStatus());
        }

        String targetCode = req.targetWarehouseCode().trim().toUpperCase(Locale.ROOT);
        var targetWh = jdbc.query(
                "SELECT id, name FROM " + t.warehouses + " WHERE UPPER(code) = ?",
                (rs, i) -> new Object[]{UUID.fromString(rs.getString("id")), rs.getString("name")},
                targetCode
        ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Target warehouse not found: " + targetCode));

        UUID targetWhId = (UUID) targetWh[0];
        String targetWhName = (String) targetWh[1];
        if (targetWhId.equals(current.warehouseId())) {
            throw new BadRequestException("Target warehouse must differ from current warehouse");
        }

        String nextCustodianType = normalizeOrDefault(req.custodianType(), "WAREHOUSE", CUSTODIAN_TYPES, "custodianType");
        String nextCustodianName = (req.custodianName() == null || req.custodianName().isBlank())
                ? targetWhName : req.custodianName().trim();
        Timestamp now = Timestamp.from(Instant.now());

        jdbc.update(
                "UPDATE " + t.vehicles + " SET warehouse_id = ?, location_label = ?, custodian_type = ?, custodian_id = ?, " +
                "custodian_name = ?, version = version + 1, updated_at = ? WHERE id = ?",
                targetWhId, req.locationLabel(), nextCustodianType, targetWhId, nextCustodianName, now, id
        );

        if (current.skuId() != null && current.warehouseId() != null) {
            adjustAggregateStock(t, current.warehouseId(), current.skuId(), -1, "TRANSFER_OUT", "SERIALIZED_VEHICLE",
                    current.assetCode(), "Transferred " + current.vin() + " to " + targetCode, actorId, demo, now);
            adjustAggregateStock(t, targetWhId, current.skuId(), 1, "TRANSFER_IN", "SERIALIZED_VEHICLE",
                    current.assetCode(), "Received " + current.vin() + " from " + current.warehouseCode(), actorId, demo, now);
        }

        insertHistory(t, id, "TRANSFERRED", current.warehouseId(), targetWhId, current.inventoryStatus(),
                current.inventoryStatus(), current.qualityStatus(), current.qualityStatus(),
                current.custodianName(), nextCustodianName, req.referenceCode(), req.notes().trim(), actorId, now);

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
        if ("HOLD".equals(action)) {
            if (Set.of("SOLD", "DELIVERED", "RETIRED").contains(current.inventoryStatus())) {
                throw new BadRequestException("Cannot place QC hold on " + current.inventoryStatus() + " unit");
            }
            nextQuality = "HOLD";
            nextStatus = "QC_HOLD";
            eventType = "QC_HOLD";
        } else if ("RELEASE".equals(action)) {
            if (!"HOLD".equals(current.qualityStatus()) && !"PENDING".equals(current.qualityStatus())) {
                throw new BadRequestException("Unit is not in HOLD or PENDING quality state");
            }
            nextQuality = "PASSED";
            nextStatus = (req.targetInventoryStatus() == null || req.targetInventoryStatus().isBlank())
                    ? "AVAILABLE" : req.targetInventoryStatus().trim().toUpperCase(Locale.ROOT);
            if (!Set.of("AVAILABLE", "DEALER_RECEIVED", "DEMO").contains(nextStatus)) {
                throw new BadRequestException("Invalid release target status: " + nextStatus);
            }
            eventType = "QC_RELEASED";
        } else {
            throw new BadRequestException("Quality action must be HOLD or RELEASE");
        }

        jdbc.update(
                "UPDATE " + t.vehicles + " SET quality_status = ?, inventory_status = ?, version = version + 1, updated_at = ? WHERE id = ?",
                nextQuality, nextStatus, now, id
        );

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

        Set<String> allowed = ALLOWED_TRANSITIONS.getOrDefault(current.inventoryStatus(), Set.of());
        if (!allowed.contains(nextStatus)) {
            throw new BadRequestException("Invalid lifecycle transition: " + current.inventoryStatus() + " -> " + nextStatus);
        }
        if ("AVAILABLE".equals(nextStatus) && "HOLD".equals(current.qualityStatus())) {
            throw new BadRequestException("Release QC hold before marking unit AVAILABLE");
        }

        String nextCustodianType = normalizeOrDefault(req.custodianType(), current.custodianType(), CUSTODIAN_TYPES, "custodianType");
        String nextCustodianName = (req.custodianName() == null || req.custodianName().isBlank())
                ? current.custodianName() : req.custodianName().trim();
        String nextOwnershipType = normalizeOrDefault(req.ownershipType(), current.ownershipType(), OWNERSHIP_TYPES, "ownershipType");
        String nextOwnerParty = (req.ownerPartyName() == null || req.ownerPartyName().isBlank())
                ? current.ownerPartyName() : req.ownerPartyName().trim();
        Timestamp now = Timestamp.from(Instant.now());

        jdbc.update(
                "UPDATE " + t.vehicles + " SET inventory_status = ?, custodian_type = ?, custodian_name = ?, " +
                "ownership_type = ?, owner_party_name = ?, version = version + 1, updated_at = ? WHERE id = ?",
                nextStatus, nextCustodianType, nextCustodianName, nextOwnershipType, nextOwnerParty, now, id
        );

        insertHistory(t, id, "STATUS_CHANGED", current.warehouseId(), current.warehouseId(), current.inventoryStatus(),
                nextStatus, current.qualityStatus(), current.qualityStatus(), current.custodianName(), nextCustodianName,
                null, req.notes().trim(), actorId, now);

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
        jdbc.update(
                "UPDATE " + t.components + " SET active = FALSE, removed_at = ? WHERE vehicle_unit_id = ? AND component_type = ? AND active = TRUE",
                now, id, type
        );
        insertComponent(t, id, type, nextSerial, req.reason().trim(), actorId, now);

        jdbc.update(
                "UPDATE " + t.vehicles + " SET " + column + " = ?, version = version + 1, updated_at = ? WHERE id = ?",
                nextSerial, now, id
        );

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
        long total = countQuery("SELECT COUNT(*) FROM " + t.vehicles);
        long available = countQuery("SELECT COUNT(*) FROM " + t.vehicles + " WHERE inventory_status = 'AVAILABLE'");
        long qcHold = countQuery("SELECT COUNT(*) FROM " + t.vehicles + " WHERE inventory_status = 'QC_HOLD' OR quality_status = 'HOLD'");
        long inTransit = countQuery("SELECT COUNT(*) FROM " + t.vehicles + " WHERE inventory_status = 'IN_TRANSIT'");
        long sold = countQuery("SELECT COUNT(*) FROM " + t.vehicles + " WHERE inventory_status IN ('SOLD', 'DELIVERED')");

        List<SerializedVehicleDtos.VehicleReconciliationRow> rows = jdbc.query(
                "SELECT w.code AS warehouse_code, s.sku_code, b.on_hand_qty, " +
                "(SELECT COUNT(*) FROM " + t.vehicles + " v WHERE v.warehouse_id = b.warehouse_id AND v.sku_id = b.sku_id AND v.inventory_status NOT IN ('RETIRED', 'SOLD', 'DELIVERED')) AS unit_count " +
                "FROM " + t.balances + " b " +
                "JOIN " + t.warehouses + " w ON w.id = b.warehouse_id " +
                "JOIN " + t.skus + " s ON s.id = b.sku_id " +
                "WHERE s.serial_tracked = TRUE " +
                "AND EXISTS (SELECT 1 FROM " + t.vehicles + " sv WHERE sv.sku_id = b.sku_id) " +
                "ORDER BY w.code, s.sku_code",
                (rs, i) -> {
                    int bal = rs.getInt("on_hand_qty");
                    long units = rs.getLong("unit_count");
                    return new SerializedVehicleDtos.VehicleReconciliationRow(
                            rs.getString("warehouse_code"), rs.getString("sku_code"), bal, units, bal == units
                    );
                }
        );

        boolean rowsBalanced = rows.stream().allMatch(SerializedVehicleDtos.VehicleReconciliationRow::matched);
        long dupVins = countQuery("SELECT COUNT(*) FROM (SELECT vin FROM " + t.vehicles + " GROUP BY vin HAVING COUNT(*) > 1) d");
        boolean noDupVins = dupVins == 0;

        List<ErpDtos.ReconciliationCheck> checks = List.of(
                new ErpDtos.ReconciliationCheck("VIN Uniqueness Integrity", noDupVins, "Duplicate VIN groups: " + dupVins),
                new ErpDtos.ReconciliationCheck("Serialized Units vs Serial-Tracked Warehouse Balances", rowsBalanced,
                        rows.isEmpty() ? "No serial-tracked SKU balances yet" : rows.size() + " warehouse/SKU pairs verified")
        );

        return new SerializedVehicleDtos.VehicleReconciliationReport(
                rowsBalanced && noDupVins,
                new SerializedVehicleDtos.VehicleOverviewSummary(total, available, qcHold, inTransit, sold),
                rows,
                checks
        );
    }

    private void assertUniqueSerials(SchemaTables t, String vin, String motor, String battery, String charger) {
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

    private void adjustAggregateStock(
            SchemaTables t, UUID whId, UUID skuId, int deltaOnHand,
            String movementType, String refType, String refId, String reason,
            UUID actorId, boolean demo, Timestamp now
    ) {
        int updated = jdbc.update(
                "UPDATE " + t.balances + " SET on_hand_qty = on_hand_qty + ?, updated_at = ? " +
                "WHERE warehouse_id = ? AND sku_id = ? AND on_hand_qty + ? >= 0",
                deltaOnHand, now, whId, skuId, deltaOnHand
        );
        if (updated == 0) {
            Integer exists = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM " + t.balances + " WHERE warehouse_id = ? AND sku_id = ?",
                    Integer.class, whId, skuId
            );
            if (exists != null && exists > 0) {
                throw new ConflictException("Insufficient aggregate warehouse stock for transfer/outbound");
            }
            if (deltaOnHand < 0) {
                throw new ConflictException("Insufficient aggregate warehouse stock (no balance row)");
            }
            if (demo) {
                jdbc.update(
                        "INSERT INTO demo_workspace.demo_stock_balances (id, warehouse_id, sku_id, on_hand_qty, reserved_qty, damaged_qty, updated_at) " +
                        "VALUES (?, ?, ?, ?, 0, 0, ?)",
                        UUID.randomUUID(), whId, skuId, deltaOnHand, now
                );
            } else {
                jdbc.update(
                        "INSERT INTO warehouse_stock_balances (id, warehouse_id, sku_id, on_hand_qty, reserved_qty, damaged_qty, version, updated_at) " +
                        "VALUES (?, ?, ?, ?, 0, 0, 0, ?)",
                        UUID.randomUUID(), whId, skuId, deltaOnHand, now
                );
            }
        }

        if (demo) {
            String whCode = jdbc.queryForObject("SELECT code FROM demo_workspace.demo_warehouses WHERE id = ?", String.class, whId);
            String skuCode = jdbc.queryForObject("SELECT sku_code FROM demo_workspace.demo_skus WHERE id = ?", String.class, skuId);
            jdbc.update(
                    "INSERT INTO demo_workspace.demo_stock_movements (id, warehouse_code, sku_code, movement_type, delta_on_hand, delta_reserved, delta_damaged, reason, actor_id, created_at) " +
                    "VALUES (?, ?, ?, ?, ?, 0, 0, ?, ?, ?)",
                    UUID.randomUUID(), whCode, skuCode, movementType, deltaOnHand, reason, actorId, now
            );
        } else {
            String moveNo = "MOV-SV-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
            jdbc.update(
                    "INSERT INTO warehouse_stock_movements (id, movement_number, warehouse_id, sku_id, movement_type, delta_on_hand, delta_reserved, delta_damaged, unit_cost_paise, reference_type, reference_id, reason, approval_status, actor_user_id, created_at) " +
                    "VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?, 'APPROVED', ?, ?)",
                    UUID.randomUUID(), moveNo, whId, skuId, movementType, deltaOnHand, refType, refId, reason, actorId, now
            );
        }
    }

    private void insertComponent(SchemaTables t, UUID unitId, String type, String serial, String reason, UUID actorId, Timestamp now) {
        jdbc.update(
                "INSERT INTO " + t.components + " (id, vehicle_unit_id, component_type, serial_number, active, assigned_at, reason, actor_user_id) " +
                "VALUES (?, ?, ?, ?, TRUE, ?, ?, ?)",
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
