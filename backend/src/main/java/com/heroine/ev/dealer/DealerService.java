package com.heroine.ev.dealer;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class DealerService {

    private final DealerRepository dealerRepository;
    private final AuditService auditService;

    public DealerService(DealerRepository dealerRepository, AuditService auditService) {
        this.dealerRepository = dealerRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<DealerDtos.DealerView> listDealers(String city) {
        if (city != null && !city.isBlank() && !OdishaLocationPolicy.isVerifiedOdishaCity(city)) {
            return List.of();
        }
        List<Dealer> dealers = (city == null || city.isBlank())
                ? dealerRepository.findAllByActiveTrueOrderByCityAscNameAsc()
                : dealerRepository.findAllByActiveTrueAndCityIgnoreCaseOrderByNameAsc(city.trim());
        return dealers.stream()
                .filter(OdishaLocationPolicy::isVerifiedPublicOdishaDealer)
                .map(DealerService::toView)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DealerDtos.DealerView> listAdminDealers(String city, Boolean active, String q) {
        String normCity = (city == null || city.isBlank()) ? null : city.trim();
        String normQ = (q == null || q.isBlank()) ? null : "%" + q.trim().toLowerCase() + "%";
        return dealerRepository.searchAdmin(normCity, active, normQ).stream()
                .map(DealerService::toView)
                .toList();
    }

    @Transactional(readOnly = true)
    public DealerDtos.DealerView getBySlug(String slug) {
        Dealer d = dealerRepository.findBySlugAndActiveTrue(slug)
                .filter(OdishaLocationPolicy::isVerifiedPublicOdishaDealer)
                .orElseThrow(() -> new ResourceNotFoundException("Dealer not found: " + slug));
        return toView(d);
    }

    @Transactional(readOnly = true)
    public DealerDtos.DealerView getById(UUID id) {
        Dealer d = dealerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Dealer not found"));
        return toView(d);
    }

    @Transactional
    public DealerDtos.DealerView createDealer(DealerDtos.CreateDealerRequest req, UUID actorId) {
        OdishaLocationPolicy.validateOdishaDealerInput(req.name(), req.city(), req.address());
        String slug = req.slug().trim().toLowerCase();
        if (dealerRepository.findBySlugIgnoreCase(slug).isPresent()) {
            throw new ConflictException("Dealer slug already exists: " + slug);
        }
        Dealer d = new Dealer();
        d.setSlug(slug);
        d.setName(req.name().trim());
        d.setCity(req.city().trim());
        d.setAddress(req.address().trim());
        d.setPhone(req.phone() != null && !req.phone().isBlank() ? req.phone().trim() : null);
        d.setOperatingHours(req.operatingHours().trim());
        d.setFlagship(req.flagship());
        d.setActive(true);
        d = dealerRepository.save(d);
        auditService.log(actorId, "DEALER_CREATED", "DEALER", d.getSlug(), "Created dealer " + d.getName());
        return toView(d);
    }

    @Transactional
    public DealerDtos.DealerView updateDealer(UUID id, DealerDtos.UpdateDealerRequest req, UUID actorId) {
        if (req.active()) {
            OdishaLocationPolicy.validateOdishaDealerInput(req.name(), req.city(), req.address());
        }
        Dealer d = dealerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Dealer not found"));
        d.setName(req.name().trim());
        d.setCity(req.city().trim());
        d.setAddress(req.address().trim());
        d.setPhone(req.phone() != null && !req.phone().isBlank() ? req.phone().trim() : null);
        d.setOperatingHours(req.operatingHours().trim());
        d.setFlagship(req.flagship());
        d.setActive(req.active());
        d = dealerRepository.save(d);
        auditService.log(actorId, "DEALER_UPDATED", "DEALER", d.getSlug(), "Updated dealer " + d.getName());
        return toView(d);
    }

    @Transactional
    public DealerDtos.DealerView updateStatus(UUID id, boolean active, UUID actorId) {
        Dealer d = dealerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Dealer not found"));
        if (active) {
            OdishaLocationPolicy.validateOdishaDealerInput(d.getName(), d.getCity(), d.getAddress());
        }
        d.setActive(active);
        d = dealerRepository.save(d);
        auditService.log(actorId, active ? "DEALER_ACTIVATED" : "DEALER_DEACTIVATED",
                "DEALER", d.getSlug(), "Active set to " + active);
        return toView(d);
    }

    public static DealerDtos.DealerView toView(Dealer d) {
        return new DealerDtos.DealerView(
                d.getId(), d.getSlug(), d.getName(), d.getCity(),
                d.getAddress(), d.getPhone(), d.getOperatingHours(), d.isFlagship(), d.isActive()
        );
    }
}
