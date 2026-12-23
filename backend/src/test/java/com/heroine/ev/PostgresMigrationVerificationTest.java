package com.heroine.ev;

import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.dealer.DealerRepository;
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

    @Test
    void appliesAllThirteenMigrationsToTheVerifiedDisposableDatabase() {
        List<String> versions = jdbc.queryForList(
                "SELECT version FROM flyway_schema_history WHERE success = TRUE AND version IS NOT NULL ORDER BY installed_rank",
                String.class
        );
        assertEquals(17, versions.size(), "Expected all V1-V17 migrations in the fresh test database");
        assertEquals(List.of("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17"), versions);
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
}
