/**
 * Owner decision record for vehicle pricing authority.
 *
 * The backend V3 seed and the frontend static catalogue disagree for Veloce Urban:
 *   - Frontend static price: INR 1,19,900 (src/data/vehicles.ts)
 *   - Backend V3 seed:       INR 1,14,900 (V3__create_vehicle_catalog_tables.sql)
 *
 * No price is chosen automatically. Production payment/pricing activation stays
 * blocked for this vehicle until a named owner records an explicit approval in
 * this file and every authoritative source is synchronized with regression tests.
 */
export interface PricingOwnerDecision {
  decisionId: string;
  vehicleSlug: string;
  vehicleName: string;
  status: 'PENDING_OWNER_APPROVAL' | 'APPROVED';
  candidateSources: {
    frontendStaticInr: number;
    backendV3SeedInr: number;
  };
  approvedExShowroomInr: number | null;
  approvalReference: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  affectedComponents: string[];
  requiredSynchronization: string[];
}

export const VELOCE_URBAN_PRICING_DECISION: PricingOwnerDecision = {
  decisionId: 'PHASE48.1-PRICING-001',
  vehicleSlug: 'veloce-urban',
  vehicleName: 'Veloce Urban',
  status: 'PENDING_OWNER_APPROVAL',
  candidateSources: {
    frontendStaticInr: 119900,
    backendV3SeedInr: 114900,
  },
  approvedExShowroomInr: null,
  approvalReference: null,
  approvedBy: null,
  approvedAt: null,
  affectedComponents: [
    'src/data/vehicles.ts',
    'src/lib/pricing/authoritative-catalog.ts',
    'src/lib/commerce/pricing-authority.ts',
    'src/lib/configurator/engine.ts',
    'backend/src/main/resources/db/migration/V3__create_vehicle_catalog_tables.sql',
    'backend/src/main/resources/db/migration/V3__create_vehicle_catalog_tables.sql (vehicle_variants seed rows)',
    'Customer-facing pricing / reservation / checkout flows',
    'docs/PHASE_48_1_OWNER_DECISIONS.md',
  ],
  requiredSynchronization: [
    'Record approvedExShowroomInr plus approvedBy/approvalReference/approvedAt here.',
    'Set status to APPROVED.',
    'Synchronize frontend static price, backend seed/migration and live catalogue API price.',
    'Add regression tests asserting every source reports the approved amount.',
  ],
};

const OWNER_DECISIONS: readonly PricingOwnerDecision[] = [VELOCE_URBAN_PRICING_DECISION];

export function getPricingOwnerDecision(slug: string): PricingOwnerDecision | null {
  return OWNER_DECISIONS.find((d) => d.vehicleSlug === slug) ?? null;
}

/**
 * Returns a blocking reason while a vehicle's pricing decision is unresolved.
 * Approved decisions with a valid positive price unblock activation.
 */
export function getPricingActivationBlocker(slug: string): string | null {
  const decision = getPricingOwnerDecision(slug);
  if (!decision) return null;
  if (
    decision.status === 'APPROVED' &&
    typeof decision.approvedExShowroomInr === 'number' &&
    decision.approvedExShowroomInr > 0 &&
    Boolean(decision.approvedBy) &&
    Boolean(decision.approvalReference)
  ) {
    return null;
  }
  return (
    `Pricing activation blocked pending owner decision ${decision.decisionId} for ` +
    `${decision.vehicleName} (frontend INR ${decision.candidateSources.frontendStaticInr} vs ` +
    `backend INR ${decision.candidateSources.backendV3SeedInr}).`
  );
}
