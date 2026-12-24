package com.heroine.ev;

import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.dealer.DealerRepository;
import com.heroine.ev.erp.AccountingService;
import com.heroine.ev.erp.ErpDtos;
import com.heroine.ev.erp.ProcurementGrnDtos;
import com.heroine.ev.erp.ProcurementGrnService;
import com.heroine.ev.erp.ProcurementSalesService;
import com.heroine.ev.erp.SerializedVehicleDtos;
import com.heroine.ev.erp.SerializedVehicleService;
import com.heroine.ev.erp.WarehouseInventoryService;
import com.heroine.ev.inventory.InventoryDtos;
import com.heroine.ev.inventory.InventoryService;
import com.heroine.ev.vehicle.VehicleDtos;
import com.heroine.ev.vehicle.VehicleService;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import org.springframework.test.context.ActiveProfiles;

import javax.sql.DataSource;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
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
    @Autowired private DataSource dataSource;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private VehicleService vehicleService;
    @Autowired private InventoryService inventoryService;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private WarehouseInventoryService warehouseInventoryService;
    @Autowired private SerializedVehicleService serializedVehicleService;
    @Autowired private ProcurementSalesService procurementSalesService;
    @Autowired private ProcurementGrnService procurementGrnService;
    @Autowired private AccountingService accountingService;

    @Test
    void appliesAllThirteenMigrationsToTheVerifiedDisposableDatabase() {
        List<String> versions = jdbc.queryForList(
                "SELECT version FROM flyway_schema_history WHERE success = TRUE AND version IS NOT NULL ORDER BY installed_rank",
                String.class
        );
        assertEquals(21, versions.size(), "Expected all V1-V20 migrations in the fresh test database");
        assertEquals(List.of("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17", "17.1", "18", "19", "20"), versions);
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

    @Test
    void phase572TwentyUnitProcurementGrnQcAndThreeWayMatchOnPostgres17() throws Exception {
        UUID actorId = UUID.randomUUID();
        warehouseInventoryService.createWarehouse(
                new ErpDtos.CreateWarehouseRequest("PG-572-WH", "PG Odisha Hub", "Bhubaneswar", "Odisha", "CENTRAL"), actorId);
        warehouseInventoryService.createSku(
                new ErpDtos.CreateSkuRequest("PG-572-SCOOT", "Heroine Prime 57.2", "VEHICLE", 10000000L, 14999000L, 500, 2, true), actorId);
        procurementSalesService.createSupplier(
                new ErpDtos.CreateSupplierRequest("PG-SUP-A", "Example Supplier A", "Rajesh", "rajesh@example.com", "+919000000000", "21AAAAA0000A1Z5", 30), actorId);

        var po = procurementSalesService.createPurchaseOrder(
                new ErpDtos.CreatePurchaseOrderRequest("PG-SUP-A", "PG-572-WH",
                        List.of(new ErpDtos.PurchaseOrderItemInput("PG-572-SCOOT", 20, 10000000L, 500))),
                actorId);
        procurementSalesService.approvePurchaseOrder(po.id(), actorId);
        UUID poLineId = procurementGrnService.getPurchaseOrderDetail(po.id()).lines().getFirst().id();

        // First delivery: 12 units (10 PASS, 1 HOLD, 1 FAIL) -> outstanding 8
        java.util.List<ProcurementGrnDtos.SerializedUnitReceiptInput> batch1 = new java.util.ArrayList<>();
        for (int i = 1; i <= 12; i++) {
            batch1.add(new ProcurementGrnDtos.SerializedUnitReceiptInput(
                    "PG572-VIN-" + i, "PG572-MTR-" + i, "PG572-BAT-" + i, null, null, null, null, "Bay-" + i));
        }
        var grn1 = procurementGrnService.createGrn(po.id(), new ProcurementGrnDtos.CreateGrnRequest(
                "PG-CH-001", "SHIP-1", "PG-572-WH", "pg-idem-grn-1", "First delivery 12",
                List.of(new ProcurementGrnDtos.GrnLineInput(poLineId, 12, batch1))), actorId);
        for (int i = 0; i < 10; i++) {
            procurementGrnService.inspectGrnItem(grn1.id(), new ProcurementGrnDtos.SubmitQcInspectionRequest(
                    grn1.inspections().get(i).id(), "PASS", null, "Passed", null), actorId);
        }
        procurementGrnService.inspectGrnItem(grn1.id(), new ProcurementGrnDtos.SubmitQcInspectionRequest(
                grn1.inspections().get(10).id(), "HOLD", "MINOR_PAINT", "Hold for polish", null), actorId);
        procurementGrnService.inspectGrnItem(grn1.id(), new ProcurementGrnDtos.SubmitQcInspectionRequest(
                grn1.inspections().get(11).id(), "FAIL", "CHASSIS_DENT", "Rejected", null), actorId);

        var midLine = procurementGrnService.getPurchaseOrderDetail(po.id()).lines().getFirst();
        assertEquals(20, midLine.orderedQty());
        assertEquals(12, midLine.receivedQty());
        assertEquals(10, midLine.acceptedQty());
        assertEquals(1, midLine.qcHoldQty());
        assertEquals(1, midLine.rejectedQty());
        assertEquals(8, midLine.outstandingQty());

        // Concurrency test: two simultaneous GRNs trying to receive 6 each when only 8 remain -> exactly 1 succeeds
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch gate = new CountDownLatch(1);
        int[] rxCounts = new int[2];
        java.util.List<Future<?>> rxFutures = new java.util.ArrayList<>();
        for (int t = 0; t < 2; t++) {
            final int idx = t;
            rxFutures.add(pool.submit(() -> {
                try {
                    gate.await(5, TimeUnit.SECONDS);
                    java.util.List<ProcurementGrnDtos.SerializedUnitReceiptInput> units = new java.util.ArrayList<>();
                    for (int k = 1; k <= 6; k++) {
                        int num = 100 + idx * 10 + k;
                        units.add(new ProcurementGrnDtos.SerializedUnitReceiptInput(
                                "PG572-CONC-VIN-" + num, "PG572-CONC-MTR-" + num, "PG572-CONC-BAT-" + num, null, null, null, null, null));
                    }
                    procurementGrnService.createGrn(po.id(), new ProcurementGrnDtos.CreateGrnRequest(
                            "PG-CH-CONC-" + idx, null, "PG-572-WH", "pg-idem-conc-" + idx, "Concurrent",
                            List.of(new ProcurementGrnDtos.GrnLineInput(poLineId, 6, units))), actorId);
                    synchronized (rxCounts) { rxCounts[0]++; }
                } catch (BadRequestException ex) {
                    synchronized (rxCounts) { rxCounts[1]++; }
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                }
            }));
        }
        gate.countDown();
        for (var f : rxFutures) f.get(15, TimeUnit.SECONDS);
        pool.shutdown();
        assertEquals(1, rxCounts[0], "Exactly one 6-unit GRN should succeed against 8 remaining");
        assertEquals(1, rxCounts[1], "Second 6-unit GRN must fail with BadRequestException");

        // Second delivery: remaining 2 units + release the 1 HOLD -> total received=20, accepted=19, rejected=1
        java.util.List<ProcurementGrnDtos.SerializedUnitReceiptInput> batchLast = List.of(
                new ProcurementGrnDtos.SerializedUnitReceiptInput("PG572-VIN-19", "PG572-MTR-19", "PG572-BAT-19", null, null, null, null, null),
                new ProcurementGrnDtos.SerializedUnitReceiptInput("PG572-VIN-20", "PG572-MTR-20", "PG572-BAT-20", null, null, null, null, null)
        );
        var grnLast = procurementGrnService.createGrn(po.id(), new ProcurementGrnDtos.CreateGrnRequest(
                "PG-CH-LAST", "SHIP-3", "PG-572-WH", "pg-idem-last", "Final 2",
                List.of(new ProcurementGrnDtos.GrnLineInput(poLineId, 2, batchLast))), actorId);
        for (var insp : grnLast.inspections()) {
            procurementGrnService.inspectGrnItem(grnLast.id(), new ProcurementGrnDtos.SubmitQcInspectionRequest(
                    insp.id(), "PASS", null, "Passed", null), actorId);
        }
        // Pass the 6 concurrent units + release the 1 held unit from GRN 1
        var detailAll = procurementGrnService.getPurchaseOrderDetail(po.id());
        for (var g : detailAll.grns()) {
            for (var insp : g.inspections()) {
                if ("PENDING".equals(insp.decision()) || "HOLD".equals(insp.decision())) {
                    procurementGrnService.inspectGrnItem(g.id(), new ProcurementGrnDtos.SubmitQcInspectionRequest(
                            insp.id(), "PASS", null, "Final pass", null), actorId);
                }
            }
        }

        var finalLine = procurementGrnService.getPurchaseOrderDetail(po.id()).lines().getFirst();
        assertEquals(20, finalLine.receivedQty());
        assertEquals(19, finalLine.acceptedQty());
        assertEquals(0, finalLine.qcHoldQty());
        assertEquals(1, finalLine.rejectedQty());
        assertEquals(0, finalLine.outstandingQty());

        // Refresh PO detail after all QC PASSes so eligibleToInvoiceQty reflects all 19 accepted units
        detailAll = procurementGrnService.getPurchaseOrderDetail(po.id());
        List<ProcurementGrnDtos.GrnAllocationInput> allocs = detailAll.grns().stream()
                .map(g -> new ProcurementGrnDtos.GrnAllocationInput(g.lines().getFirst().id(), g.lines().getFirst().eligibleToInvoiceQty()))
                .filter(a -> a.allocatedQty() > 0)
                .toList();
        assertTrue(allocs.size() >= 2, "Invoice must allocate across multiple GRNs");
        var inv = procurementGrnService.registerSupplierInvoice(new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "PG-SINV-001", java.time.LocalDate.now(), 0L, 0L, "pg-idem-sinv-1",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(poLineId, null, 19, 10000000L, 500, allocs))), actorId);
        assertEquals("MATCHED", inv.matchStatus());
        var postedInv = procurementGrnService.approveAndPostSupplierInvoice(inv.id(), actorId);
        assertEquals("POSTED", postedInv.matchStatus());

        var rec = procurementGrnService.getReconciliation();
        assertTrue(rec.balanced(), "PostgreSQL 17 procurement/GRN/GRNI reconciliation must be balanced: " + rec.discrepancies());
        assertEquals(0L, rec.grniNetBalancePaise(), "All accepted GRNI must be cleared after matched invoice posting");
    }

    @Test
    void phase5721HardeningGrnAllocationsIdempotencyPartialQcAndLegacyOnPostgres17() throws Exception {
        UUID actorId = UUID.randomUUID();
        warehouseInventoryService.createWarehouse(
                new ErpDtos.CreateWarehouseRequest("PG-5721-WH", "PG 57.2.1 Hub", "Cuttack", "Odisha", "REGIONAL"), actorId);
        // Non-serialized SKU for partial quantity-aware QC testing
        warehouseInventoryService.createSku(
                new ErpDtos.CreateSkuRequest("PG-5721-BAT", "Heroine LFP Pack", "BATTERY", 2000000L, 3000000L, 500, 5, false), actorId);
        procurementSalesService.createSupplier(
                new ErpDtos.CreateSupplierRequest("PG-SUP-5721", "Odisha Cells Ltd", "Asha", "asha@example.com", "+919000000099", "21BBBBB0000B1Z5", 30), actorId);

        var po = procurementSalesService.createPurchaseOrder(
                new ErpDtos.CreatePurchaseOrderRequest("PG-SUP-5721", "PG-5721-WH",
                        List.of(new ErpDtos.PurchaseOrderItemInput("PG-5721-BAT", 12, 2000000L, 500))),
                actorId);
        procurementSalesService.approvePurchaseOrder(po.id(), actorId);
        UUID poLineId = procurementGrnService.getPurchaseOrderDetail(po.id()).lines().getFirst().id();

        // 1. Concurrent identical GRN requests with same idempotencyKey -> 1 GRN created, both succeed returning same ID
        var grnReq = new ProcurementGrnDtos.CreateGrnRequest(
                "PG-CH-5721-1", "SHIP-5721", "PG-5721-WH", "pg-5721-idem-grn", "Non-serialized 12",
                List.of(new ProcurementGrnDtos.GrnLineInput(poLineId, 12, List.of())));
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch gate = new CountDownLatch(1);
        List<UUID> grnIds = Collections.synchronizedList(new ArrayList<>());
        for (int t = 0; t < 2; t++) {
            pool.submit(() -> {
                try {
                    gate.await(5, TimeUnit.SECONDS);
                    grnIds.add(procurementGrnService.createGrn(po.id(), grnReq, actorId).id());
                } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
            });
        }
        gate.countDown();
        pool.shutdown();
        assertTrue(pool.awaitTermination(15, TimeUnit.SECONDS));
        assertEquals(2, grnIds.size());
        assertEquals(grnIds.get(0), grnIds.get(1), "Identical concurrent GRN retries must return same GRN ID");

        // Reusing same idempotencyKey with different payload -> ConflictException
        assertThrows(ConflictException.class, () -> procurementGrnService.createGrn(po.id(), new ProcurementGrnDtos.CreateGrnRequest(
                "PG-CH-5721-DIFF", "SHIP-5721", "PG-5721-WH", "pg-5721-idem-grn", "Different challan",
                List.of(new ProcurementGrnDtos.GrnLineInput(poLineId, 12, List.of()))), actorId));

        UUID grnId = grnIds.get(0);
        var grn = procurementGrnService.getGrn(grnId);
        UUID grnLineId = grn.lines().getFirst().id();
        UUID inspId = grn.inspections().getFirst().id();

        // 2. Non-serialized partial QC: 12 received -> 10 PASS, 1 HOLD, 1 FAIL
        var afterQc = procurementGrnService.inspectGrnItem(grnId, new ProcurementGrnDtos.SubmitQcInspectionRequest(
                inspId, "PASS", "MINOR", "10 pass, 1 hold, 1 fail", null, 10, 1, 1), actorId);
        var qLine = afterQc.lines().getFirst();
        assertEquals(12, qLine.receivedQty());
        assertEquals(10, qLine.acceptedQty());
        assertEquals(1, qLine.qcHoldQty());
        assertEquals(1, qLine.explicitHoldQty());
        assertEquals(1, qLine.rejectedQty());

        // Release the 1 held unit -> accepted=11, qcHold=0, rejected=1
        var afterRelease = procurementGrnService.inspectGrnItem(grnId, new ProcurementGrnDtos.SubmitQcInspectionRequest(
                inspId, "PASS", null, "Released 1 held unit", null, 1, 0, 0), actorId);
        assertEquals(11, afterRelease.lines().getFirst().acceptedQty());
        assertEquals(0, afterRelease.lines().getFirst().qcHoldQty());

        // 3. Freight/discount blocked & negative total rejected
        var freightInv = procurementGrnService.registerSupplierInvoice(new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "PG-SINV-FRT", java.time.LocalDate.now(), 5000L, 0L, "pg-idem-frt",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(poLineId, grnLineId, 5, 2000000L, 500))), actorId);
        assertEquals("BLOCKED", freightInv.matchStatus());
        assertThrows(BadRequestException.class, () -> procurementGrnService.approveAndPostSupplierInvoice(freightInv.id(), actorId));
        assertThrows(BadRequestException.class, () -> procurementGrnService.registerSupplierInvoice(new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "PG-SINV-NEG", java.time.LocalDate.now(), 0L, 999999999L, "pg-idem-neg",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(poLineId, grnLineId, 1, 2000000L, 500))), actorId));

        // 4. Concurrent invoice posting against remaining 11 accepted units: two invoices of 8 each -> 1 succeeds, 1 fails ConflictException
        var invA = procurementGrnService.registerSupplierInvoice(new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "PG-SINV-A", java.time.LocalDate.now(), 0L, 0L, "pg-idem-inv-a",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(poLineId, grnLineId, 8, 2000000L, 500))), actorId);
        var invB = procurementGrnService.registerSupplierInvoice(new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "PG-SINV-B", java.time.LocalDate.now(), 0L, 0L, "pg-idem-inv-b",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(poLineId, grnLineId, 8, 2000000L, 500))), actorId);
        assertEquals("MATCHED", invA.matchStatus());
        assertEquals("MATCHED", invB.matchStatus());

        ExecutorService invPool = Executors.newFixedThreadPool(2);
        CountDownLatch invGate = new CountDownLatch(1);
        int[] postResults = new int[2];
        for (UUID invId : List.of(invA.id(), invB.id())) {
            invPool.submit(() -> {
                try {
                    invGate.await(5, TimeUnit.SECONDS);
                    procurementGrnService.approveAndPostSupplierInvoice(invId, actorId);
                    synchronized (postResults) { postResults[0]++; }
                } catch (ConflictException ex) {
                    synchronized (postResults) { postResults[1]++; }
                } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
            });
        }
        invGate.countDown();
        invPool.shutdown();
        assertTrue(invPool.awaitTermination(15, TimeUnit.SECONDS));
        assertEquals(1, postResults[0], "Exactly one concurrent invoice posting should succeed");
        assertEquals(1, postResults[1], "Second concurrent invoice posting must fail with ConflictException");

        // Reusing invoice idempotencyKey with different payload -> ConflictException
        assertThrows(ConflictException.class, () -> procurementGrnService.registerSupplierInvoice(new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "PG-SINV-DIFF", java.time.LocalDate.now(), 0L, 0L, "pg-idem-inv-a",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(poLineId, grnLineId, 1, 2000000L, 500))), actorId));

        assertTrue(procurementGrnService.getReconciliation().balanced());
    }

    @Test
    void phase5722ConcurrencyLockOrderingAndInvoiceIdempotencyOnPostgres17() throws Exception {
        UUID actorId = UUID.randomUUID();
        warehouseInventoryService.createWarehouse(
                new ErpDtos.CreateWarehouseRequest("PG-5722-WH", "PG 57.2.2 Hub", "Puri", "Odisha", "REGIONAL"), actorId);
        warehouseInventoryService.createSku(
                new ErpDtos.CreateSkuRequest("PG-5722-BAT", "Heroine Pack 57.2.2", "BATTERY", 2000000L, 3000000L, 500, 5, false), actorId);
        procurementSalesService.createSupplier(
                new ErpDtos.CreateSupplierRequest("PG-SUP-5722", "Odisha Pack Co", "Mira", "mira@example.com", "+919000000088", "21CCCCC0000C1Z5", 30), actorId);

        var po = procurementSalesService.createPurchaseOrder(
                new ErpDtos.CreatePurchaseOrderRequest("PG-SUP-5722", "PG-5722-WH",
                        List.of(new ErpDtos.PurchaseOrderItemInput("PG-5722-BAT", 10, 2000000L, 500))),
                actorId);
        procurementSalesService.approvePurchaseOrder(po.id(), actorId);
        UUID poLineId = procurementGrnService.getPurchaseOrderDetail(po.id()).lines().getFirst().id();

        var grnA = procurementGrnService.createGrn(po.id(), new ProcurementGrnDtos.CreateGrnRequest(
                "PG-CH-5722-A", null, "PG-5722-WH", "pg-5722-grn-a", "Batch A",
                List.of(new ProcurementGrnDtos.GrnLineInput(poLineId, 5, List.of()))), actorId);
        var grnB = procurementGrnService.createGrn(po.id(), new ProcurementGrnDtos.CreateGrnRequest(
                "PG-CH-5722-B", null, "PG-5722-WH", "pg-5722-grn-b", "Batch B",
                List.of(new ProcurementGrnDtos.GrnLineInput(poLineId, 5, List.of()))), actorId);

        procurementGrnService.inspectGrnItem(grnA.id(), new ProcurementGrnDtos.SubmitQcInspectionRequest(
                grnA.inspections().getFirst().id(), "PASS", null, "Pass A", null, 5, 0, 0), actorId);

        UUID grnLineA = grnA.lines().getFirst().id();
        UUID grnLineB = grnB.lines().getFirst().id();

        // 1. Concurrent QC release on GRN B vs Supplier Invoice registration on GRN A (zero deadlocks)
        ExecutorService qcVsReg = Executors.newFixedThreadPool(2);
        CountDownLatch g1 = new CountDownLatch(1);
        Future<?> fQc = qcVsReg.submit(() -> {
            g1.await(5, TimeUnit.SECONDS);
            return procurementGrnService.inspectGrnItem(grnB.id(), new ProcurementGrnDtos.SubmitQcInspectionRequest(
                    grnB.inspections().getFirst().id(), "PASS", null, "Pass B", null, 5, 0, 0), actorId);
        });
        Future<ProcurementGrnDtos.SupplierInvoiceView> fReg = qcVsReg.submit(() -> {
            g1.await(5, TimeUnit.SECONDS);
            return procurementGrnService.registerSupplierInvoice(new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                    po.id(), "PG-5722-SINV-1", java.time.LocalDate.now(), 0L, 0L, "pg-5722-idem-sinv-1",
                    List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(poLineId, grnLineA, 3, 2000000L, 500))), actorId);
        });
        g1.countDown();
        fQc.get(15, TimeUnit.SECONDS);
        var inv1 = fReg.get(15, TimeUnit.SECONDS);
        qcVsReg.shutdown();

        // 2. Concurrent identical supplier invoice submissions with same idempotencyKey -> 1 invoice, same ID
        var dupReq = new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "PG-5722-SINV-IDEM", java.time.LocalDate.now(), 0L, 0L, "pg-5722-idem-same",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(poLineId, null, 4, 2000000L, 500,
                        List.of(new ProcurementGrnDtos.GrnAllocationInput(grnLineA, 2), new ProcurementGrnDtos.GrnAllocationInput(grnLineB, 2)))));
        ExecutorService idemPool = Executors.newFixedThreadPool(2);
        CountDownLatch g2 = new CountDownLatch(1);
        List<UUID> invIds = Collections.synchronizedList(new ArrayList<>());
        for (int t = 0; t < 2; t++) {
            idemPool.submit(() -> {
                try {
                    g2.await(5, TimeUnit.SECONDS);
                    invIds.add(procurementGrnService.registerSupplierInvoice(dupReq, actorId).id());
                } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
            });
        }
        g2.countDown();
        idemPool.shutdown();
        assertTrue(idemPool.awaitTermination(15, TimeUnit.SECONDS));
        assertEquals(2, invIds.size());
        assertEquals(invIds.get(0), invIds.get(1), "Concurrent identical invoice submissions must return the same invoice ID");
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM supplier_invoices WHERE idempotency_key = 'pg-5722-idem-same'", Integer.class));
        assertEquals(2, jdbc.queryForObject("SELECT COUNT(*) FROM supplier_invoice_grn_allocations a JOIN supplier_invoice_lines l ON l.id = a.supplier_invoice_line_id WHERE l.invoice_id = ?", Integer.class, invIds.get(0)));

        // 3. Opposite-order GRN allocations ([A, B] vs [B, A]) + concurrent approval vs registration -> zero deadlocks
        var invOpp = procurementGrnService.registerSupplierInvoice(new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "PG-5722-SINV-OPP", java.time.LocalDate.now(), 0L, 0L, "pg-5722-idem-opp",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(poLineId, null, 4, 2000000L, 500,
                        List.of(new ProcurementGrnDtos.GrnAllocationInput(grnLineB, 2), new ProcurementGrnDtos.GrnAllocationInput(grnLineA, 2))))), actorId);

        ExecutorService postPool = Executors.newFixedThreadPool(2);
        CountDownLatch g3 = new CountDownLatch(1);
        int[] postCounts = new int[2];
        for (UUID id : List.of(invIds.get(0), invOpp.id())) {
            postPool.submit(() -> {
                try {
                    g3.await(5, TimeUnit.SECONDS);
                    procurementGrnService.approveAndPostSupplierInvoice(id, actorId);
                    synchronized (postCounts) { postCounts[0]++; }
                } catch (ConflictException ex) {
                    synchronized (postCounts) { postCounts[1]++; }
                } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
            });
        }
        g3.countDown();
        postPool.shutdown();
        assertTrue(postPool.awaitTermination(15, TimeUnit.SECONDS));
        // Both invIds[0] (2A+2B) and invOpp (2B+2A) succeed (4A+4B <= 5A+5B), leaving 1A+1B; inv1 (3A) must fail ConflictException!
        assertEquals(2, postCounts[0]);
        assertThrows(ConflictException.class, () -> procurementGrnService.approveAndPostSupplierInvoice(inv1.id(), actorId));

        // 4. Retry after successful transaction returns existing invoice; same invoice number with different idempotency key throws ConflictException
        var retrySame = procurementGrnService.registerSupplierInvoice(dupReq, actorId);
        assertEquals(invIds.get(0), retrySame.id());
        var diffKeySameInvNo = new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "PG-5722-SINV-IDEM", java.time.LocalDate.now(), 0L, 0L, "pg-5722-idem-DIFFERENT",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(poLineId, grnLineA, 1, 2000000L, 500)));
        assertThrows(ConflictException.class, () -> procurementGrnService.registerSupplierInvoice(diffKeySameInvNo, actorId));

        // 5. Concurrent invoice registration vs invoice posting on the same PO
        var invRegConcurrent = procurementGrnService.registerSupplierInvoice(new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po.id(), "PG-5722-SINV-REM", java.time.LocalDate.now(), 0L, 0L, "pg-5722-idem-rem",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(poLineId, grnLineA, 1, 2000000L, 500))), actorId);
        ExecutorService regVsPost = Executors.newFixedThreadPool(2);
        CountDownLatch g4 = new CountDownLatch(1);
        Future<ProcurementGrnDtos.SupplierInvoiceView> fPostRem = regVsPost.submit(() -> {
            g4.await(5, TimeUnit.SECONDS);
            return procurementGrnService.approveAndPostSupplierInvoice(invRegConcurrent.id(), actorId);
        });
        Future<ProcurementGrnDtos.SupplierInvoiceView> fRegB = regVsPost.submit(() -> {
            g4.await(5, TimeUnit.SECONDS);
            return procurementGrnService.registerSupplierInvoice(new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                    po.id(), "PG-5722-SINV-REGB", java.time.LocalDate.now(), 0L, 0L, "pg-5722-idem-regb",
                    List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(poLineId, grnLineB, 1, 2000000L, 500))), actorId);
        });
        g4.countDown();
        assertEquals("POSTED", fPostRem.get(15, TimeUnit.SECONDS).matchStatus());
        assertEquals("MATCHED", fRegB.get(15, TimeUnit.SECONDS).matchStatus());
        regVsPost.shutdown();

        var rec = procurementGrnService.getReconciliation();
        assertTrue(rec.balanced(), "PostgreSQL 17 lock-ordering & allocation invariants must reconcile: " + rec.discrepancies());

        // 6. Deliberate inconsistent record triggers balanced=false with actionable discrepancy, then restore
        jdbc.update("UPDATE grn_lines SET invoiced_qty = invoiced_qty - 1 WHERE id = ?", grnLineB);
        var brokenRec = procurementGrnService.getReconciliation();
        assertFalse(brokenRec.balanced(), "Deliberate GRN discrepancy must fail reconciliation");
        assertTrue(brokenRec.discrepancies().stream().anyMatch(d -> d.contains("GRN line")), "Discrepancy must identify GRN line");
        jdbc.update("UPDATE grn_lines SET invoiced_qty = invoiced_qty + 1 WHERE id = ?", grnLineB);
        assertTrue(procurementGrnService.getReconciliation().balanced());

        // 7. Legacy pre-V19 received_qty row preserves legacy_received_qty without fabricating accepted_qty
        var legacyPo = procurementSalesService.createPurchaseOrder(
                new ErpDtos.CreatePurchaseOrderRequest("PG-SUP-5722", "PG-5722-WH",
                        List.of(new ErpDtos.PurchaseOrderItemInput("PG-5722-BAT", 1, 2000000L, 500))),
                actorId);
        jdbc.update("UPDATE purchase_orders SET status = 'RECEIVED' WHERE id = ?", legacyPo.id());
        jdbc.update("UPDATE purchase_order_items SET received_qty = 1, legacy_received_qty = 1 WHERE po_id = ?", legacyPo.id());
        var recWithLegacy = procurementGrnService.getReconciliation();
        assertTrue(recWithLegacy.totalLegacyReceivedQty() >= 1);
        assertTrue(recWithLegacy.balanced(), "Legacy received row must reconcile without fabricating accepted_qty: " + recWithLegacy.discrepancies());
    }

    @Test
    void phase5723AggregateValidationSourceScopedGrniAndCrossPoStockLockingOnPostgres17() throws Exception {
        UUID actorId = UUID.randomUUID();
        warehouseInventoryService.createWarehouse(
                new ErpDtos.CreateWarehouseRequest("PG-5723-WH", "PG 57.2.3 Hub", "Cuttack", "Odisha", "REGIONAL"), actorId);
        warehouseInventoryService.createSku(
                new ErpDtos.CreateSkuRequest("PG-5723-SKU-X", "Heroine Pack X", "BATTERY", 1000000L, 1500000L, 500, 5, false), actorId);
        warehouseInventoryService.createSku(
                new ErpDtos.CreateSkuRequest("PG-5723-SKU-Y", "Heroine Pack Y", "BATTERY", 1200000L, 1800000L, 500, 5, false), actorId);
        procurementSalesService.createSupplier(
                new ErpDtos.CreateSupplierRequest("PG-SUP-5723", "Odisha 57.2.3 Supply", "Kiran", "kiran5723@example.com", "+919000005723", "21DDDDD5723D1Z5", 30), actorId);

        // 1. Cross-PO inventory stock locking: two independent POs, same warehouse, opposite SKU order
        var po1 = procurementSalesService.createPurchaseOrder(
                new ErpDtos.CreatePurchaseOrderRequest("PG-SUP-5723", "PG-5723-WH",
                        List.of(
                                new ErpDtos.PurchaseOrderItemInput("PG-5723-SKU-X", 6, 1000000L, 500),
                                new ErpDtos.PurchaseOrderItemInput("PG-5723-SKU-Y", 6, 1200000L, 500)
                        )), actorId);
        var po2 = procurementSalesService.createPurchaseOrder(
                new ErpDtos.CreatePurchaseOrderRequest("PG-SUP-5723", "PG-5723-WH",
                        List.of(
                                new ErpDtos.PurchaseOrderItemInput("PG-5723-SKU-Y", 4, 1200000L, 500),
                                new ErpDtos.PurchaseOrderItemInput("PG-5723-SKU-X", 4, 1000000L, 500)
                        )), actorId);
        procurementSalesService.approvePurchaseOrder(po1.id(), actorId);
        procurementSalesService.approvePurchaseOrder(po2.id(), actorId);
        var po1Lines = procurementGrnService.getPurchaseOrderDetail(po1.id()).lines();
        var po2Lines = procurementGrnService.getPurchaseOrderDetail(po2.id()).lines();
        UUID po1X = po1Lines.stream().filter(l -> l.skuCode().equals("PG-5723-SKU-X")).findFirst().orElseThrow().id();
        UUID po1Y = po1Lines.stream().filter(l -> l.skuCode().equals("PG-5723-SKU-Y")).findFirst().orElseThrow().id();
        UUID po2X = po2Lines.stream().filter(l -> l.skuCode().equals("PG-5723-SKU-X")).findFirst().orElseThrow().id();
        UUID po2Y = po2Lines.stream().filter(l -> l.skuCode().equals("PG-5723-SKU-Y")).findFirst().orElseThrow().id();

        ExecutorService crossPoPool = Executors.newFixedThreadPool(2);
        CountDownLatch crossGate = new CountDownLatch(1);
        Future<ProcurementGrnDtos.GrnView> fPo1 = crossPoPool.submit(() -> {
            crossGate.await(5, TimeUnit.SECONDS);
            return procurementGrnService.createGrn(po1.id(), new ProcurementGrnDtos.CreateGrnRequest(
                    "PG-5723-CH1", null, "PG-5723-WH", "pg-5723-grn-1", "Cross PO 1",
                    List.of(new ProcurementGrnDtos.GrnLineInput(po1X, 6, List.of()), new ProcurementGrnDtos.GrnLineInput(po1Y, 6, List.of()))), actorId);
        });
        Future<ProcurementGrnDtos.GrnView> fPo2 = crossPoPool.submit(() -> {
            crossGate.await(5, TimeUnit.SECONDS);
            return procurementGrnService.createGrn(po2.id(), new ProcurementGrnDtos.CreateGrnRequest(
                    "PG-5723-CH2", null, "PG-5723-WH", "pg-5723-grn-2", "Cross PO 2",
                    List.of(new ProcurementGrnDtos.GrnLineInput(po2Y, 4, List.of()), new ProcurementGrnDtos.GrnLineInput(po2X, 4, List.of()))), actorId);
        });
        crossGate.countDown();
        var grnPo1 = fPo1.get(15, TimeUnit.SECONDS);
        var grnPo2 = fPo2.get(15, TimeUnit.SECONDS);
        crossPoPool.shutdown();

        Integer xHold = jdbc.queryForObject(
                "SELECT b.qc_hold_qty FROM warehouse_stock_balances b JOIN warehouses w ON w.id = b.warehouse_id JOIN sku_catalog s ON s.id = b.sku_id " +
                "WHERE w.code = 'PG-5723-WH' AND s.sku_code = 'PG-5723-SKU-X'", Integer.class);
        Integer yHold = jdbc.queryForObject(
                "SELECT b.qc_hold_qty FROM warehouse_stock_balances b JOIN warehouses w ON w.id = b.warehouse_id JOIN sku_catalog s ON s.id = b.sku_id " +
                "WHERE w.code = 'PG-5723-WH' AND s.sku_code = 'PG-5723-SKU-Y'", Integer.class);
        assertEquals(10, xHold);
        assertEquals(10, yHold);

        // QC PASS all lines on PO1
        for (var insp : grnPo1.inspections()) {
            procurementGrnService.inspectGrnItem(grnPo1.id(), new ProcurementGrnDtos.SubmitQcInspectionRequest(
                    insp.id(), "PASS", null, "Pass all", null, 6, 0, 0), actorId);
        }
        for (var insp : grnPo2.inspections()) {
            procurementGrnService.inspectGrnItem(grnPo2.id(), new ProcurementGrnDtos.SubmitQcInspectionRequest(
                    insp.id(), "PASS", null, "Pass all", null, 4, 0, 0), actorId);
        }
        UUID po1GrnLineX = grnPo1.lines().stream().filter(l -> l.poLineId().equals(po1X)).findFirst().orElseThrow().id();
        UUID po1GrnLineY = grnPo1.lines().stream().filter(l -> l.poLineId().equals(po1Y)).findFirst().orElseThrow().id();

        // 2. Aggregate invoice allocation validation: duplicate PO line & duplicate GRN line rejected
        assertThrows(BadRequestException.class, () -> procurementGrnService.registerSupplierInvoice(
                new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                        po1.id(), "PG-5723-DUP-PO", LocalDate.now(), 0L, 0L, "pg-5723-dup-po",
                        List.of(
                                new ProcurementGrnDtos.SupplierInvoiceLineInput(po1X, po1GrnLineX, 2, 1000000L, 500),
                                new ProcurementGrnDtos.SupplierInvoiceLineInput(po1X, po1GrnLineX, 2, 1000000L, 500)
                        )), actorId));
        assertThrows(BadRequestException.class, () -> procurementGrnService.registerSupplierInvoice(
                new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                        po1.id(), "PG-5723-DUP-GRN", LocalDate.now(), 0L, 0L, "pg-5723-dup-grn",
                        List.of(
                                new ProcurementGrnDtos.SupplierInvoiceLineInput(po1X, po1GrnLineX, 2, 1000000L, 500),
                                new ProcurementGrnDtos.SupplierInvoiceLineInput(po1Y, po1GrnLineX, 2, 1200000L, 500)
                        )), actorId));

        // Aggregate over-allocation produces QUANTITY_VARIANCE
        var overInv = procurementGrnService.registerSupplierInvoice(new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po1.id(), "PG-5723-OVER", LocalDate.now(), 0L, 0L, "pg-5723-over",
                List.of(new ProcurementGrnDtos.SupplierInvoiceLineInput(po1X, po1GrnLineX, 7, 1000000L, 500))), actorId);
        assertEquals("QUANTITY_VARIANCE", overInv.matchStatus());

        // Consume 4 of po1X via valid posted invoice, then verify concurrent/competing 4-unit invoice rolls back cleanly on ConflictException
        var validInv = procurementGrnService.registerSupplierInvoice(new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po1.id(), "PG-5723-OK", LocalDate.now(), 0L, 0L, "pg-5723-ok",
                List.of(
                        new ProcurementGrnDtos.SupplierInvoiceLineInput(po1X, po1GrnLineX, 4, 1000000L, 500),
                        new ProcurementGrnDtos.SupplierInvoiceLineInput(po1Y, po1GrnLineY, 4, 1200000L, 500)
                )), actorId);
        var competingInv = procurementGrnService.registerSupplierInvoice(new ProcurementGrnDtos.RegisterSupplierInvoiceRequest(
                po1.id(), "PG-5723-COMP", LocalDate.now(), 0L, 0L, "pg-5723-comp",
                List.of(
                        new ProcurementGrnDtos.SupplierInvoiceLineInput(po1X, po1GrnLineX, 4, 1000000L, 500),
                        new ProcurementGrnDtos.SupplierInvoiceLineInput(po1Y, po1GrnLineY, 1, 1200000L, 500)
                )), actorId);
        assertEquals("POSTED", procurementGrnService.approveAndPostSupplierInvoice(validInv.id(), actorId).matchStatus());
        assertThrows(ConflictException.class, () -> procurementGrnService.approveAndPostSupplierInvoice(competingInv.id(), actorId));
        // Rollback check: po1Y invoiced_qty must remain 4 (not 5)
        assertEquals(4, jdbc.queryForObject("SELECT invoiced_qty FROM grn_lines WHERE id = ?", Integer.class, po1GrnLineY));

        // 3. Source-scoped GRNI reconciliation: unrelated journal entry touching 2015 must not break reconciliation
        accountingService.postJournal(new ErpDtos.CreateJournalRequest(
                LocalDate.now(), "MANUAL_ADJUSTMENT", "ADJ-5723", "ADJ-5723", "Unrelated manual 2015 entry",
                List.of(
                        new ErpDtos.JournalLineInput("2010", 50000L, 0L, "FINANCE", "Unrelated AP debit"),
                        new ErpDtos.JournalLineInput("2015", 0L, 50000L, "FINANCE", "Unrelated 2015 credit")
                )), actorId);
        var rec = procurementGrnService.getReconciliation();
        assertTrue(rec.balanced(), "Source-scoped GRNI reconciliation must ignore unrelated 2015 postings: " + rec.discrepancies());
    }

    @Test
    void phase5723RealV19ToV20LegacyMigrationOnPostgres17() throws Exception {
        String dbName = "legacy_v19_test";
        String baseUrl;
        try (var conn = dataSource.getConnection()) {
            baseUrl = conn.getMetaData().getURL();
        }
        String legacyUrl = baseUrl.replaceFirst("/[^/?]+(\\?.*)?$", "/" + dbName + "$1");
        String pgUser = System.getenv().getOrDefault("SPRING_DATASOURCE_USERNAME", "postgres");
        String pgPass = System.getenv().getOrDefault("SPRING_DATASOURCE_PASSWORD", "postgres");

        jdbc.execute("DROP DATABASE IF EXISTS " + dbName + " WITH (FORCE)");
        jdbc.execute("CREATE DATABASE " + dbName);
        SingleConnectionDataSource legacyDs = new SingleConnectionDataSource(legacyUrl, pgUser, pgPass, true);
        try {
            Flyway.configure()
                    .dataSource(legacyDs)
                    .locations("classpath:db/migration")
                    .target("19")
                    .load()
                    .migrate();

            JdbcTemplate legacyJdbc = new JdbcTemplate(legacyDs);
            UUID supId = UUID.randomUUID();
            UUID whId = UUID.randomUUID();
            UUID skuId = UUID.randomUUID();
            UUID poId = UUID.randomUUID();
            UUID poLineId = UUID.randomUUID();
            UUID actorId = UUID.randomUUID();

            legacyJdbc.update("INSERT INTO suppliers (id, code, name, active) VALUES (?, 'SUP-V19', 'Legacy V19 Supplier', TRUE)", supId);
            legacyJdbc.update("INSERT INTO warehouses (id, code, name, city, state, warehouse_type, active) VALUES (?, 'WH-V19', 'Legacy V19 Hub', 'Bhubaneswar', 'Odisha', 'CENTRAL', TRUE)", whId);
            legacyJdbc.update("INSERT INTO sku_catalog (id, sku_code, name, category, unit_cost_paise, selling_price_paise, tax_rate_bps, reorder_level, serial_tracked, active) " +
                    "VALUES (?, 'SKU-V19', 'Legacy V19 Scooter', 'VEHICLE', 10000000, 12000000, 500, 2, TRUE, TRUE)", skuId);
            legacyJdbc.update("INSERT INTO purchase_orders (id, po_number, supplier_id, warehouse_id, status, total_paise, created_by) " +
                    "VALUES (?, 'PO-V19-HIST', ?, ?, 'RECEIVED', 30000000, ?)", poId, supId, whId, actorId);
            legacyJdbc.update("INSERT INTO purchase_order_items (id, po_id, sku_id, quantity, received_qty, accepted_qty, qc_hold_qty, rejected_qty, unit_cost_paise, tax_rate_bps) " +
                    "VALUES (?, ?, ?, 3, 3, 0, 0, 0, 10000000, 500)", poLineId, poId, skuId);

            Flyway.configure()
                    .dataSource(legacyDs)
                    .locations("classpath:db/migration")
                    .target("20")
                    .load()
                    .migrate();

            var row = legacyJdbc.queryForMap(
                    "SELECT quantity, received_qty, accepted_qty, qc_hold_qty, rejected_qty, legacy_received_qty FROM purchase_order_items WHERE id = ?",
                    poLineId
            );
            assertEquals(3, ((Number) row.get("received_qty")).intValue());
            assertEquals(3, ((Number) row.get("legacy_received_qty")).intValue(), "V20 must backfill historical received_qty into legacy_received_qty");
            assertEquals(0, ((Number) row.get("accepted_qty")).intValue(), "V20 must not fabricate accepted_qty");
            assertEquals(0, ((Number) row.get("qc_hold_qty")).intValue());
            assertEquals(0, ((Number) row.get("rejected_qty")).intValue());
        } finally {
            legacyDs.destroy();
            jdbc.execute("DROP DATABASE IF EXISTS " + dbName + " WITH (FORCE)");
        }
    }
}
