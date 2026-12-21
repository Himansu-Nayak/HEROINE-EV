package com.heroine.ev.vehicle;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class VehicleService {

    private final VehicleRepository vehicleRepository;
    private final AuditService auditService;

    public VehicleService(VehicleRepository vehicleRepository, AuditService auditService) {
        this.vehicleRepository = vehicleRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<VehicleDtos.VehicleSummary> listActiveVehicles() {
        return vehicleRepository.findAllByActiveTrueOrderByBasePriceInrAsc().stream()
                .map(v -> new VehicleDtos.VehicleSummary(
                        v.getId(),
                        v.getSlug(),
                        v.getName(),
                        v.getCategory(),
                        v.getTagline(),
                        v.getBasePriceInr(),
                        v.getRangeKm(),
                        v.getTopSpeedKmh(),
                        v.getSprint040()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public VehicleDtos.VehicleDetail getVehicleBySlug(String slug) {
        Vehicle v = vehicleRepository.findBySlugAndActiveTrue(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found: " + slug));

        List<VehicleDtos.VariantSummary> variants = v.getVariants().stream()
                .filter(VehicleVariant::isActive)
                .map(vr -> new VehicleDtos.VariantSummary(
                        vr.getId(),
                        vr.getCode(),
                        vr.getName(),
                        vr.getColorwayName(),
                        vr.getColorwayHex(),
                        vr.getPriceDeltaInr()
                ))
                .toList();

        List<VehicleDtos.SpecificationItem> specs = v.getSpecifications().stream()
                .map(sp -> new VehicleDtos.SpecificationItem(
                        sp.getSpecGroup(),
                        sp.getSpecKey(),
                        sp.getSpecValue()
                ))
                .toList();

        return new VehicleDtos.VehicleDetail(
                v.getId(),
                v.getSlug(),
                v.getName(),
                v.getCategory(),
                v.getTagline(),
                v.getBasePriceInr(),
                v.getRangeKm(),
                v.getTopSpeedKmh(),
                v.getSprint040(),
                variants,
                specs
        );
    }

    @Transactional(readOnly = true)
    public List<VehicleDtos.AdminVehicleView> listAllForAdmin() {
        return vehicleRepository.findAllByOrderByBasePriceInrAsc().stream()
                .map(VehicleService::toAdminView)
                .toList();
    }

    @Transactional
    public VehicleDtos.AdminVehicleView createVehicle(VehicleDtos.CreateVehicleRequest req, UUID actorId) {
        String slug = req.slug().trim().toLowerCase();
        if (vehicleRepository.existsBySlugIgnoreCase(slug)) {
            throw new ConflictException("Vehicle slug already exists: " + slug);
        }
        Vehicle v = new Vehicle();
        v.setSlug(slug);
        v.setName(req.name().trim());
        v.setCategory(req.category().trim());
        v.setTagline(req.tagline().trim());
        v.setBasePriceInr(req.basePriceInr());
        v.setRangeKm(req.rangeKm());
        v.setTopSpeedKmh(req.topSpeedKmh());
        v.setSprint040(req.sprint040().trim());
        v.setActive(true);
        v = vehicleRepository.save(v);
        auditService.log(actorId, "ADMIN_VEHICLE_CREATED", "VEHICLE", v.getSlug(),
                "Created vehicle " + v.getName());
        return toAdminView(v);
    }

    @Transactional
    public VehicleDtos.AdminVehicleView updateVehicle(UUID id, VehicleDtos.UpdateVehicleRequest req, UUID actorId) {
        Vehicle v = vehicleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found"));
        v.setName(req.name().trim());
        v.setCategory(req.category().trim());
        v.setTagline(req.tagline().trim());
        v.setBasePriceInr(req.basePriceInr());
        v.setRangeKm(req.rangeKm());
        v.setTopSpeedKmh(req.topSpeedKmh());
        v.setSprint040(req.sprint040().trim());
        v = vehicleRepository.save(v);
        auditService.log(actorId, "ADMIN_VEHICLE_UPDATED", "VEHICLE", v.getSlug(),
                "Updated vehicle " + v.getName());
        return toAdminView(v);
    }

    @Transactional
    public VehicleDtos.AdminVehicleView updateVehicleStatus(UUID id, boolean active, UUID actorId) {
        Vehicle v = vehicleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found"));
        v.setActive(active);
        v = vehicleRepository.save(v);
        auditService.log(actorId, "ADMIN_VEHICLE_STATUS_UPDATED", "VEHICLE", v.getSlug(),
                "Set active=" + active);
        return toAdminView(v);
    }

    public static VehicleDtos.AdminVehicleView toAdminView(Vehicle v) {
        return new VehicleDtos.AdminVehicleView(
                v.getId(),
                v.getSlug(),
                v.getName(),
                v.getCategory(),
                v.getTagline(),
                v.getBasePriceInr(),
                v.getRangeKm(),
                v.getTopSpeedKmh(),
                v.getSprint040(),
                v.isActive(),
                v.getCreatedAt(),
                v.getUpdatedAt()
        );
    }
}
