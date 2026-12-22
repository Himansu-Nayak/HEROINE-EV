export type PricingAuthorityStatus = 'VERIFIED_MATCH' | 'PENDING_OWNER_CONFIRMATION';

export interface AuthoritativeVehiclePrice {
  slug: string;
  name: string;
  exShowroomInr: number;
  onRoadInr: number | null;
  onRoadStatus: 'QUOTATION_REQUIRED' | 'CONFIRMED';
  discountInr: number;
  emiMonthly: string;
  pricingAuthorityStatus: PricingAuthorityStatus;
  discrepancyNote: string | null;
}

export const KNOWN_BACKEND_V3_BASE_PRICES_INR: Record<string, number> = {
  'pulse-s': 139900,
  'apex-gt': 159900,
  'veloce-urban': 114900,
};

export const FRONTEND_STATIC_PRICES_INR: Record<string, { name: string; priceInr: number; emiMonthly: string }> = {
  'pulse-s': { name: 'Pulse S', priceInr: 139900, emiMonthly: '₹3,990/mo' },
  'apex-gt': { name: 'Apex GT', priceInr: 159900, emiMonthly: '₹4,590/mo' },
  'veloce-urban': { name: 'Veloce Urban', priceInr: 119900, emiMonthly: '₹3,390/mo' },
};

/**
 * Reconciles frontend catalog pricing against the authoritative backend V3 / API price.
 * Never silently hides a pricing mismatch: flags PENDING_OWNER_CONFIRMATION when backend
 * and frontend differ (e.g. Veloce Urban ₹1,14,900 in V3 vs ₹1,19,900 in static data).
 */
export function reconcileVehiclePricing(
  slug: string,
  liveBackendPriceInr?: number | null
): AuthoritativeVehiclePrice {
  const staticModel = FRONTEND_STATIC_PRICES_INR[slug];
  if (!staticModel) {
    throw new Error(`Unknown vehicle slug in authoritative catalog: ${slug}`);
  }

  const authoritativeBackendPrice =
    typeof liveBackendPriceInr === 'number' && liveBackendPriceInr > 0
      ? liveBackendPriceInr
      : KNOWN_BACKEND_V3_BASE_PRICES_INR[slug] ?? staticModel.priceInr;

  const hasMismatch = authoritativeBackendPrice !== staticModel.priceInr;

  return {
    slug,
    name: staticModel.name,
    exShowroomInr: authoritativeBackendPrice,
    onRoadInr: null,
    onRoadStatus: 'QUOTATION_REQUIRED',
    discountInr: 0,
    emiMonthly: staticModel.emiMonthly,
    pricingAuthorityStatus: hasMismatch ? 'PENDING_OWNER_CONFIRMATION' : 'VERIFIED_MATCH',
    discrepancyNote: hasMismatch
      ? `Price mismatch detected for ${staticModel.name}: backend=${authoritativeBackendPrice} INR vs frontend=${staticModel.priceInr} INR. Owner confirmation required.`
      : null,
  };
}

export function getAuthoritativeCatalogAudit(): AuthoritativeVehiclePrice[] {
  return Object.keys(FRONTEND_STATIC_PRICES_INR).map((slug) => reconcileVehiclePricing(slug));
}
