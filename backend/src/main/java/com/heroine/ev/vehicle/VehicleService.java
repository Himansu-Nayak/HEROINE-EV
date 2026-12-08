package com.heroine.ev.vehicle;

import com.heroine.ev.common.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class VehicleService {

    private final VehicleRepository vehicleRepository;

    public VehicleService(VehicleRepository vehicleRepository) {
        this.vehicleRepository = vehicleRepository;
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
}
