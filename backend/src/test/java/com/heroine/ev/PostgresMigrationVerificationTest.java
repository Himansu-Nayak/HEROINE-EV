package com.heroine.ev;

import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.dealer.DealerRepository;
import com.heroine.ev.erp.ErpDtos;
import com.heroine.ev.erp.SerializedVehicleDtos;
import com.heroine.ev.erp.SerializedVehicleService;
import com.heroine.ev.erp.WarehouseInventoryService;
import com.heroine.ev.inventory.InventoryDtos;
import com.heroine.ev.inventory.InventoryService;
import com.heroine.ev.vehicle.VehicleDtos;
import com.heroine.ev.vehicle.VehicleService;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Requires a run-owned disposable PostgreSQL 17 cluster prepared by
 * scripts/test/run-disposable-postgres.(ps1|sh). Excluded from default Surefire
 * runs via the "disposable-postgres" tag and executed only through the
 * disposable-postgres Maven profile.
 */
@Tag("disposable-postgres")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@ActiveProfiles("postgres-test")
@Import(PostgresTestIsolationConfiguration.class)
class PostgresMigrationVerificationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private VehicleService vehicleService;
    @Autowired private InventoryService inventoryService;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private WarehouseInventoryService warehouseInventoryService;
    @Autowired private SerializedVehicleService serializedVehicleService;

    @Test
    void appliesAllThirteenMigrationsToTheVerifiedDisposableDatabase() {
        List<String> versions = jdbc.queryForList(
                "SELECT version FROM flyway_schema_history WHERE success = TRUE AND version IS NOT NULL ORDER BY installed_rank",
                String.class
        );
        assertEquals(19, versions.size(), "Expected all V1-V18 migrations in the fresh test database");
        assertEquals(List.of("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17", "17.1", "18"), versions);
        assertTrue(jdbc.queryForObject("SELECT current_setting('server_encoding') = 'UTF8'", Boolean.class));
        String serverVersion = jdbc.queryForObject("SELECT current_setting('server_version')", String.class);
        assertTrue(serverVersion != null && serverVersion.startsWith("17"),
                "Expected PostgreSQL 17.x, got: " + serverVersion);
    }

    @Test
    void verifiesVehicleCrudAndConcurrentInventoryAdjustmentsOnRealPostgres17() throws Exception {
        UUID actorId = null;

        // 1. Vehicle CRUD + duplicate slug + soft deactivate/reactivate
        var createVeh = new VehicleDtos.CreateVehicleRequest(
                "odisha-pg-verify", "HEROINE Odisha PG Verify", "Urban",
                "Real PostgreSQL 17 verification vehicle", 121000, 145, 80, "3.2s"
        );
        var createdVeh = vehicleService.createVehicle(createVeh, actorId);
        assertTrue(createdVeh.active());
        assertThrows(ConflictException.class, () -> vehicleService.createVehicle(createVeh, actorId));

        var updatedVeh = vehicleService.updateVehicle(
                createdVeh.id(),
                new VehicleDtos.UpdateVehicleRequest(
                        "HEROINE Odisha PG Verify v2", "Urban",
                        "Updated on real PostgreSQL 17", 125000, 150, 82, "3.0s"
                ),
                actorId
        );
        assertEquals(125000, updatedVeh.basePriceInr());

        var deactivated = vehicleService.updateVehicleStatus(createdVeh.id(), false, actorId);
        assertFalse(deactivated.active());
        var reactivated = vehicleService.updateVehicleStatus(createdVeh.id(), true, actorId);
        assertTrue(reactivated.active());

        // 2. Inventory CRUD + duplicate + negative rejection
        UUID dealerId = dealerRepository.findAll().get(0).getId();
        var createInv = new InventoryDtos.CreateInventoryRequest(
                dealerId, createdVeh.id(), "pearl-white", 10, "PG 17 initial stock"
        );
        var createdInv = inventoryService.create(createInv, actorId);
        assertEquals(10, createdInv.availableQty());
        assertThrows(ConflictException.class, () -> inventoryService.create(createInv, actorId));
        assertThrows(BadRequestException.class, () -> inventoryService.adjust(
                createdInv.id(), new InventoryDtos.AdjustInventoryRequest(-25, "Should fail negative"), actorId
        ));

        // 3. Concurrent stock adjustments (+5 and +7 simultaneously -> exact final qty 22, 3 movements)
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Future<InventoryDtos.InventoryView> f1 = pool.submit(() -> {
                ready.countDown();
                start.await();
                return inventoryService.adjust(
                        createdInv.id(), new InventoryDtos.AdjustInventoryRequest(5, "Concurrent batch A"), actorId
                );
            });
            Future<InventoryDtos.InventoryView> f2 = pool.submit(() -> {
                ready.countDown();
                start.await();
                return inventoryService.adjust(
                        createdInv.id(), new InventoryDtos.AdjustInventoryRequest(7, "Concurrent batch B"), actorId
                );
            });
            assertTrue(ready.await(5, TimeUnit.SECONDS));
            start.countDown();
            f1.get(15, TimeUnit.SECONDS);
            f2.get(15, TimeUnit.SECONDS);
        } finally {
            pool.shutdownNow();
        }

        Integer finalQty = jdbc.queryForObject(
                "SELECT available_qty FROM vehicle_inventory WHERE id = ?", Integer.class, createdInv.id()
        );
        Integer moveCount = jdbc.queryForObject(
                "SELECT COUNT(*) FROM inventory_movements WHERE inventory_id = ?", Integer.class, createdInv.id()
        );
        assertEquals(22, finalQty, "Concurrent PESSIMISTIC_WRITE adjustments must not lose updates");
        assertEquals(3, moveCount, "Expected 1 initial + 2 concurrent movement audit rows");
    }

    @Test
    void serializedVehicleRegistryAndReconciliationWorkOnPostgres17() throws Exception {
        UUID actorId = UUID.randomUUID();
        warehouseInventoryService.createWarehouse(
                new ErpDtos.CreateWarehouseRequest("PG-WH-SRC", "PG Odisha Src", "Bhubaneswar", "Odisha", "CENTRAL"), actorId);
        warehouseInventoryService.createWarehouse(
                new ErpDtos.CreateWarehouseRequest("PG-WH-DST", "PG Cuttack Dst", "Cuttack", "Odisha", "REGIONAL"), actorId);
        warehouseInventoryService.createSku(
                new ErpDtos.CreateSkuRequest("PG-SKU-EV", "PG Heroine Prime", "VEHICLE", 10000000L, 14999000L, 500, 2, true), actorId);

        java.util.concurrent.ExecutorService pool = java.util.concurrent.Executors.newFixedThreadPool(2);
        java.util.concurrent.CountDownLatch gate = new java.util.concurrent.CountDownLatch(1);
        int[] counts = new int[2];
        java.util.List<java.util.concurrent.Future<?>> futures = new java.util.ArrayList<>();
        for (int t = 0; t < 2; t++) {
            final int idx = t;
            futures.add(pool.submit(() -> {
                try {
                    gate.await(5, TimeUnit.SECONDS);
                    serializedVehicleService.registerVehicle(new SerializedVehicleDtos.RegisterVehicleUnitRequest(
                            null, "PG-VIN-0001", "PG-SKU-EV", "Heroine Prime", "Odisha", "Onyx",
                            "PG-MTR-" + idx, "PG-BAT-" + idx, null, "PG-WH-SRC",
                            null, "WAREHOUSE", null, "COMPANY_OWNED", null, null, "QC_PENDING", null
                    ), actorId, false);
                    synchronized (counts) { counts[0]++; }
                } catch (ConflictException ex) {
                    synchronized (counts) { counts[1]++; }
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                }
            }));
        }
        gate.countDown();
        for (var f : futures) f.get(15, TimeUnit.SECONDS);
        pool.shutdown();
        assertEquals(1, counts[0], "Exactly one concurrent VIN registration should succeed on PostgreSQL 17");
        assertEquals(1, counts[1], "Exactly one concurrent VIN registration should fail with ConflictException");

        UUID unitId = serializedVehicleService.listVehicles("PG-VIN-0001", null, null, null, null, 0, 10, false)
                .items().getFirst().id();

        // 1. QC_PENDING -> HOLD -> transfer QC_HOLD bucket -> RELEASE -> transfer AVAILABLE
        serializedVehicleService.applyQualityAction(unitId, new SerializedVehicleDtos.QualityActionRequest("HOLD", "PG QC Hold", null), actorId, false);
        serializedVehicleService.transferVehicle(unitId, new SerializedVehicleDtos.TransferVehicleRequest("PG-WH-DST", null, "WAREHOUSE", null, null, "PG QC_HOLD Transfer"), actorId, false);
        assertTrue(serializedVehicleService.reconcile(false).balanced());

        serializedVehicleService.applyQualityAction(unitId, new SerializedVehicleDtos.QualityActionRequest("RELEASE", "PG QC Passed", null), actorId, false);
        serializedVehicleService.transferVehicle(unitId, new SerializedVehicleDtos.TransferVehicleRequest("PG-WH-SRC", null, "WAREHOUSE", null, null, "PG AVAILABLE Transfer"), actorId, false);

        // 2. Ownership mutation rejection & arbitrary SOLD/DELIVERED reference rejection
        assertThrows(BadRequestException.class, () -> serializedVehicleService.transitionStatus(
                unitId, new SerializedVehicleDtos.TransitionStatusRequest("DEMO", "Escalate ownership", null, null, null, "CONSIGNMENT", "External"), actorId, false));
        assertThrows(BadRequestException.class, () -> serializedVehicleService.transitionStatus(
                unitId, new SerializedVehicleDtos.TransitionStatusRequest("SOLD", "Manual sale", "ORD-FAKE-01", null, null, null, null), actorId, false));
        assertThrows(BadRequestException.class, () -> serializedVehicleService.transitionStatus(
                unitId, new SerializedVehicleDtos.TransitionStatusRequest("DELIVERED", "Manual delivery", "DEL-FAKE-01", null, null, null, null), actorId, false));

        // 3. RESERVED QC FAIL rejection, transfer RESERVED bucket -> AVAILABLE -> DEMO -> transfer DEMO bucket -> DAMAGED -> HOLD -> RELEASE
        serializedVehicleService.transitionStatus(unitId, new SerializedVehicleDtos.TransitionStatusRequest("RESERVED", "Reserve", null, null, null, null, null), actorId, false);
        assertThrows(BadRequestException.class, () -> serializedVehicleService.applyQualityAction(
                unitId, new SerializedVehicleDtos.QualityActionRequest("FAIL", "Reserved fail rejected", null), actorId, false));
        serializedVehicleService.transferVehicle(unitId, new SerializedVehicleDtos.TransferVehicleRequest("PG-WH-DST", null, "WAREHOUSE", null, null, "PG RESERVED Transfer"), actorId, false);
        serializedVehicleService.transitionStatus(unitId, new SerializedVehicleDtos.TransitionStatusRequest("AVAILABLE", "Unreserve", null, null, null, null, null), actorId, false);
        serializedVehicleService.transitionStatus(unitId, new SerializedVehicleDtos.TransitionStatusRequest("DEMO", "Demo", null, null, null, null, null), actorId, false);
        serializedVehicleService.transferVehicle(unitId, new SerializedVehicleDtos.TransferVehicleRequest("PG-WH-SRC", null, "WAREHOUSE", null, null, "PG DEMO Transfer"), actorId, false);
        serializedVehicleService.applyQualityAction(unitId, new SerializedVehicleDtos.QualityActionRequest("FAIL", "PG Fail", null), actorId, false);
        assertThrows(BadRequestException.class, () -> serializedVehicleService.applyQualityAction(
                unitId, new SerializedVehicleDtos.QualityActionRequest("RELEASE", "Should fail", null), actorId, false));
        assertEquals(0L, serializedVehicleService.reconcile(false).summary().qcHoldUnits(), "DAMAGED unit must not count as qcHoldUnits");
        serializedVehicleService.transferVehicle(unitId, new SerializedVehicleDtos.TransferVehicleRequest("PG-WH-DST", null, "WAREHOUSE", null, null, "PG DAMAGED Transfer"), actorId, false);
        serializedVehicleService.applyQualityAction(unitId, new SerializedVehicleDtos.QualityActionRequest("HOLD", "Move damaged to QC hold", null), actorId, false);
        serializedVehicleService.applyQualityAction(unitId, new SerializedVehicleDtos.QualityActionRequest("RELEASE", "Pass after repair", null), actorId, false);

        // 4. Repeated component swap A -> B -> C -> A (append-only events + single current assignment) & no-op rejection
        String origPgBat = serializedVehicleService.getDetail(unitId, false).unit().batterySerial();
        assertThrows(BadRequestException.class, () -> serializedVehicleService.swapComponent(
                unitId, new SerializedVehicleDtos.SwapComponentRequest("BATTERY", origPgBat, "No-op"), actorId, false));
        for (String bat : List.of("PG-BAT-B", "PG-BAT-C", origPgBat)) {
            serializedVehicleService.swapComponent(unitId, new SerializedVehicleDtos.SwapComponentRequest("BATTERY", bat, "PG Swap " + bat), actorId, false);
        }
        var detail = serializedVehicleService.getDetail(unitId, false);
        assertEquals(origPgBat, detail.unit().batterySerial());
        assertEquals(1L, detail.components().stream().filter(c -> c.active() && "BATTERY".equals(c.componentType())).count());
        assertTrue(detail.components().size() >= 7);
        Integer currentRowCount = jdbc.queryForObject(
                "SELECT COUNT(*) FROM serialized_vehicle_component_current WHERE vehicle_unit_id = ? AND component_type = 'BATTERY'",
                Integer.class, unitId);
        assertEquals(1, currentRowCount);

        // 5. Return from SOLD/DELIVERED -> QC_PENDING -> RELEASE, plus RETIRED transfer rejection
        jdbc.update("UPDATE serialized_vehicles SET inventory_status = 'SOLD' WHERE id = ?", unitId);
        jdbc.update("UPDATE warehouse_stock_balances SET on_hand_qty = on_hand_qty - 1 WHERE warehouse_id = (SELECT warehouse_id FROM serialized_vehicles WHERE id = ?) AND sku_id = (SELECT sku_id FROM serialized_vehicles WHERE id = ?)", unitId, unitId);
        serializedVehicleService.transitionStatus(unitId, new SerializedVehicleDtos.TransitionStatusRequest("RETURNED", "Returned from SOLD", "RET-PG-1", null, null, null, null), actorId, false);
        serializedVehicleService.applyQualityAction(unitId, new SerializedVehicleDtos.QualityActionRequest("RELEASE", "Pass return", null), actorId, false);
        serializedVehicleService.transitionStatus(unitId, new SerializedVehicleDtos.TransitionStatusRequest("RETIRED", "Retire unit", null, null, null, null, null), actorId, false);
        assertThrows(BadRequestException.class, () -> serializedVehicleService.transferVehicle(
                unitId, new SerializedVehicleDtos.TransferVehicleRequest("PG-WH-SRC", null, "WAREHOUSE", null, null, "Should fail retired"), actorId, false));

        var rec = serializedVehicleService.reconcile(false);
        assertTrue(rec.balanced(), "PostgreSQL 17 serialized reconciliation should be balanced: " + rec.discrepancies());

        // 6. Demo workspace seeded reconciliation & isolation check on real PostgreSQL 17
        var demoRec = serializedVehicleService.reconcile(true);
        assertTrue(demoRec.balanced(), "Seeded demo workspace must reconcile cleanly: " + demoRec.discrepancies());

        var demoPage = serializedVehicleService.listVehicles("PG-VIN-0001", null, null, null, null, 0, 10, true);
        assertEquals(0, demoPage.totalItems(), "Demo workspace must not see production PG-VIN-0001");

        // 7. Negative tests: Flyway-installed PostgreSQL immutability triggers block BOTH UPDATE & DELETE on all 4 history/component tables
        assertThrows(Exception.class, () ->
                jdbc.update("DELETE FROM serialized_vehicle_history WHERE vehicle_unit_id = ?", unitId));
        assertThrows(Exception.class, () ->
                jdbc.update("UPDATE serialized_vehicle_history SET notes = 'tampered' WHERE vehicle_unit_id = ?", unitId));
        assertThrows(Exception.class, () ->
                jdbc.update("DELETE FROM serialized_vehicle_components WHERE vehicle_unit_id = ?", unitId));
        assertThrows(Exception.class, () ->
                jdbc.update("UPDATE serialized_vehicle_components SET reason = 'tampered' WHERE vehicle_unit_id = ?", unitId));
        assertThrows(Exception.class, () ->
                jdbc.update("DELETE FROM demo_workspace.demo_serialized_vehicle_history WHERE id = '00000000-0000-4000-8000-00000000de21'"));
        assertThrows(Exception.class, () ->
                jdbc.update("UPDATE demo_workspace.demo_serialized_vehicle_history SET notes = 'tampered' WHERE id = '00000000-0000-4000-8000-00000000de21'"));
        assertThrows(Exception.class, () ->
                jdbc.update("DELETE FROM demo_workspace.demo_serialized_vehicle_components WHERE id = '00000000-0000-4000-8000-00000000de11'"));
        assertThrows(Exception.class, () ->
                jdbc.update("UPDATE demo_workspace.demo_serialized_vehicle_components SET reason = 'tampered' WHERE id = '00000000-0000-4000-8000-00000000de11'"));
    }
}
