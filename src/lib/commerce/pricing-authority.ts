import { buildConfigurationSummary } from '../configurator/engine';
import type { VehicleConfiguration } from '../configurator/types';
import { getPricingActivationBlocker } from '../pricing/owner-decisions';

export interface PricingLineItem {
  itemType: 'VEHICLE' | 'ACCESSORY';
  code: string;
  title: string;
  quantity: number;
  unitPriceInr: number | null;
  priceVerified: boolean;
  statusLabel: string;
}

export interface AuthoritativePricingResult {
  configRef: string;
  currency: 'INR';
  lineItems: PricingLineItem[];
  verifiedVehicleBaseInr: number;
  verifiedAccessoriesInr: number;
  verifiedSubtotalInr: number;
  taxInr: number | null;
  deliveryChargeInr: number | null;
  reservationDepositInr: number | null;
  totalPayableInr: number | null;
  pricingComplete: boolean;
  quotationRequired: boolean;
  paymentEligible: boolean;
  blockedReasons: string[];
  label: 'VERIFIED_BASE_ONLY' | 'QUOTATION_REQUIRED' | 'FINAL_PAYABLE';
}

export function calculateAuthoritativePricing(
  input: Partial<VehicleConfiguration> | null | undefined,
  options?: { gatewayConfigured?: boolean }
): AuthoritativePricingResult {
  const summary = buildConfigurationSummary(input);
  const { vehicle, variant, accessories } = summary.facts;

  const lineItems: PricingLineItem[] = [
    {
      itemType: 'VEHICLE',
      code: variant.id,
      title: `${vehicle.name} (${summary.facts.finish.name})`,
      quantity: 1,
      unitPriceInr: variant.priceInr,
      priceVerified: true,
      statusLabel: 'Verified Ex-Showroom',
    },
    ...accessories.map((acc) => ({
      itemType: 'ACCESSORY' as const,
      code: acc.id,
      title: acc.name,
      quantity: 1,
      unitPriceInr: acc.priceVerified ? acc.priceInr : null,
      priceVerified: acc.priceVerified,
      statusLabel: acc.priceVerified ? 'Verified' : acc.priceFormatted,
    })),
  ];

  const quotationRequired = summary.unverified.quotationRequired;
  const pricingComplete = !quotationRequired;
  const gatewayConfigured = Boolean(options?.gatewayConfigured);

  const blockedReasons: string[] = [];
  if (quotationRequired) {
    blockedReasons.push(
      'Selected accessories have unconfirmed pricing ("Price to be announced") — studio quotation required.'
    );
  }
  const pricingActivationBlocker = getPricingActivationBlocker(vehicle.slug);
  if (pricingActivationBlocker) {
    blockedReasons.push(pricingActivationBlocker);
  }
  if (!gatewayConfigured) {
    blockedReasons.push(
      'No authorized payment gateway is configured — checkout operates in non-payment allocation hold (HELD) mode.'
    );
  }

  const paymentEligible = pricingComplete && gatewayConfigured && !pricingActivationBlocker;
  const totalPayableInr = pricingComplete ? summary.facts.verifiedSubtotalInr : null;

  return {
    configRef: summary.configRef,
    currency: 'INR',
    lineItems,
    verifiedVehicleBaseInr: summary.facts.verifiedBasePriceInr,
    verifiedAccessoriesInr: summary.facts.verifiedAccessoryPriceInr,
    verifiedSubtotalInr: summary.facts.verifiedSubtotalInr,
    taxInr: null,
    deliveryChargeInr: null,
    reservationDepositInr: null,
    totalPayableInr,
    pricingComplete,
    quotationRequired,
    paymentEligible,
    blockedReasons,
    label: quotationRequired
      ? 'QUOTATION_REQUIRED'
      : gatewayConfigured
        ? 'FINAL_PAYABLE'
        : 'VERIFIED_BASE_ONLY',
  };
}
