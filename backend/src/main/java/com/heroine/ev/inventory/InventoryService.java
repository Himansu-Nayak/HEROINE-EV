package com.heroine.ev.inventory;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.dealer.Dealer;
import com.heroine.ev.dealer.DealerRepository;
import com.heroine.ev.vehicle.Vehicle;
import com.heroine.ev.vehicle.VehicleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class InventoryService {

    private static final Set<String> ALLOWED_STATUSES = Set.of("UNVERIFIED", "ACTIVE", "INACTIVE", "OUT_OF_STOCK");

    private final VehicleInventoryRepository inventoryRepository;
    private final InventoryMovementRepository movementRepository;
    private final DealerRepository dealerRepository;
    private final VehicleRepository vehicleRepository;
    private final AuditService auditService;

    public InventoryService(
            VehicleInventoryRepository inventoryRepository,
            InventoryMovementRepository movementRepository,
            DealerRepository dealerRepository,
            VehicleRepository vehicleRepository,
            AuditService auditService
    ) {
        this.inventoryRepository = inventoryRepository;
        this.movementRepository = movementRepository;
        this.dealerRepository = dealerRepository;
        this.vehicleRepository = vehicleRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<InventoryDtos.InventoryView> listAll() {
        return inventoryRepository.findAllByOrderByUpdatedAtDesc().stream()
                .map(InventoryService::toView)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<InventoryDtos.InventoryMovementView> listMovements(UUID inventoryId) {
        if (!inventoryRepository.existsById(inventoryId)) {
            throw new ResourceNotFoundException("Inventory record not found");
        }
        return movementRepository.findAllByInventoryIdOrderByCreatedAtDesc(inventoryId).stream()
                .map(m -> new InventoryDtos.InventoryMovementView(
                        m.getId(), m.getInventory().getId(),
                        m.getDeltaAvailable(), m.getDeltaReserved(),
                        m.getReason(), m.getActorUserId(), m.getCreatedAt()
                ))
                .toList();
    }

    @Transactional
    public InventoryDtos.InventoryView create(InventoryDtos.CreateInventoryRequest req, UUID actorId) {
        Dealer dealer = dealerRepository.findById(req.dealerId())
                .orElseThrow(() -> new ResourceNotFoundException("Dealer not found"));
        Vehicle vehicle = vehicleRepository.findById(req.vehicleId())
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found"));
        String colorway = req.colorwaySlug().trim().toLowerCase();

        if (inventoryRepository.existsByDealerIdAndVehicleIdAndColorwaySlugIgnoreCase(
                dealer.getId(), vehicle.getId(), colorway)) {
            throw new ConflictException("Inventory slot already exists for this dealer, vehicle, and colorway");
        }

        VehicleInventory inv = new VehicleInventory();
        inv.setDealer(dealer);
        inv.setVehicle(vehicle);
        inv.setColorwaySlug(colorway);
        inv.setAvailableQty(req.availableQty());
        inv.setReservedQty(0);
        inv.setStatus("UNVERIFIED");
        inv = inventoryRepository.save(inv);

        InventoryMovement move = new InventoryMovement();
        move.setInventory(inv);
        move.setDeltaAvailable(req.availableQty());
        move.setDeltaReserved(0);
        move.setReason(req.reason() != null && !req.reason().isBlank()
                ? req.reason().trim() : "Initial inventory record");
        move.setActorUserId(actorId);
        movementRepository.save(move);

        auditService.log(actorId, "ADMIN_INVENTORY_CREATED", "INVENTORY", inv.getId().toString(),
                "Created slot " + vehicle.getSlug() + "/" + colorway + " qty=" + req.availableQty());
        return toView(inv);
    }

    @Transactional
    public InventoryDtos.InventoryView adjust(UUID id, InventoryDtos.AdjustInventoryRequest req, UUID actorId) {
        if (req.deltaAvailable() == 0) {
            throw new BadRequestException("Adjustment delta must be non-zero");
        }
        VehicleInventory inv = inventoryRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory record not found"));

        int prev = inv.getAvailableQty();
        int next = prev + req.deltaAvailable();
        if (next < 0) {
            throw new BadRequestException("Adjustment would result in negative inventory (" + next + ")");
        }
        inv.setAvailableQty(next);
        inv = inventoryRepository.save(inv);

        InventoryMovement move = new InventoryMovement();
        move.setInventory(inv);
        move.setDeltaAvailable(req.deltaAvailable());
        move.setDeltaReserved(0);
        move.setReason(req.reason().trim());
        move.setActorUserId(actorId);
        movementRepository.save(move);

        auditService.log(actorId, "ADMIN_INVENTORY_ADJUSTED", "INVENTORY", inv.getId().toString(),
                "Adjusted qty " + prev + " -> " + next + " (" + req.reason().trim() + ")");
        return toView(inv);
    }

    @Transactional
    public InventoryDtos.InventoryView updateStatus(UUID id, String rawStatus, UUID actorId) {
        String nextStatus = rawStatus.trim().toUpperCase();
        if (!ALLOWED_STATUSES.contains(nextStatus)) {
            throw new BadRequestException("Unsupported inventory status: " + nextStatus);
        }
        VehicleInventory inv = inventoryRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory record not found"));
        inv.setStatus(nextStatus);
        inv = inventoryRepository.save(inv);
        auditService.log(actorId, "ADMIN_INVENTORY_STATUS_UPDATED", "INVENTORY", inv.getId().toString(),
                "Set status=" + nextStatus);
        return toView(inv);
    }

    public static InventoryDtos.InventoryView toView(VehicleInventory inv) {
        return new InventoryDtos.InventoryView(
                inv.getId(),
                inv.getDealer().getId(),
                inv.getDealer().getName(),
                inv.getDealer().getCity(),
                inv.getVehicle().getId(),
                inv.getVehicle().getSlug(),
                inv.getVehicle().getName(),
                inv.getColorwaySlug(),
                inv.getAvailableQty(),
                inv.getReservedQty(),
                inv.getStatus(),
                inv.getVersion(),
                inv.getUpdatedAt()
        );
    }
}
