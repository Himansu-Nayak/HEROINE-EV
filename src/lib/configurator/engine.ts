import { VEHICLES } from '../../data/vehicles';
import { ACCESSORIES } from '../../data/ecosystem';
import { calculateCommuteSavings } from '../formatters';
import type {
  Vehicle,
  VehicleAccessory,
  VehicleConfiguration,
  VehicleConfigurationSummary,
} from './types';

export const CONFIG_STORAGE_KEY = 'heroine-ev-cfg-draft-v1';

const ACCESSORY_COMPATIBILITY_MAP: Record<string, string[]> = {
  'home-dock-pro': ['pulse-s', 'apex-gt', 'veloce-urban'],
  'carbon-modular-helmet': ['pulse-s', 'apex-gt', 'veloce-urban'],
  'touring-top-box': ['pulse-s', 'apex-gt'],
  'smart-nfc-key-fob': ['pulse-s', 'apex-gt', 'veloce-urban'],
  'ergonomic-gel-seat': ['pulse-s', 'apex-gt', 'veloce-urban'],
};

export const CONFIGURATOR_VEHICLES: Vehicle[] = VEHICLES.map((v) => {
  const seenImages = new Set<string>();
  return {
    id: v.id,
    slug: v.slug,
    name: v.name,
    tagline: v.tagline,
    badge: v.badge,
    category: v.category,
    accent: v.accent,
    priceInr: v.priceInr,
    priceFormatted: v.priceFormatted,
    emiMonthly: v.emiMonthly,
    image: v.image,
    alt: v.alt,
    description: v.description,
    specs: { ...v.specs },
    variants: [
      {
        id: `${v.id}-standard`,
        vehicleId: v.id,
        name: `${v.name} Standard Specification`,
        badge: v.badge,
        priceInr: v.priceInr,
        priceFormatted: v.priceFormatted,
        emiMonthly: v.emiMonthly,
        availabilityStatus: 'ALLOCATION_HOLD_OPEN',
      },
    ],
    finishes: v.colorways.map((cw) => {
      const resolvedImage = cw.image || v.image;
      const isUnique = !seenImages.has(resolvedImage);
      seenImages.add(resolvedImage);
      return {
        id: cw.id,
        name: cw.name,
        hex: cw.hex,
        ringClass: cw.ringClass,
        image: resolvedImage,
        hasDedicatedAsset: isUnique || Boolean(cw.image),
      };
    }),
    availability: {
      allocationHoldOpen: true,
      statusLabel: 'Non-Payment Allocation Hold Open',
      stockVerified: false,
    },
  };
});

export const CONFIGURATOR_ACCESSORIES: VehicleAccessory[] = ACCESSORIES.map((a) => ({
  id: a.id,
  name: a.name,
  category: a.category,
  priceInr: a.priceInr,
  priceVerified: a.priceInr > 0,
  priceFormatted: a.priceFormatted,
  badge: a.badge,
  compatibilityNote:
    a.id === 'touring-top-box'
      ? 'Compatible with Pulse S & Apex GT rear rail mounts; not compatible with Veloce Urban.'
      : a.compatibility,
  compatibilityConfirmed: false,
  compatibleVehicleIds: ACCESSORY_COMPATIBILITY_MAP[a.id] ?? ['pulse-s'],
  image: a.image,
  alt: a.alt,
  description: a.description,
  specs: [...a.specs],
}));

export function getDefaultConfiguration(vehicleId?: string): VehicleConfiguration {
  const vehicle =
    CONFIGURATOR_VEHICLES.find((v) => v.id === vehicleId) ?? CONFIGURATOR_VEHICLES[0];
  return {
    vehicleId: vehicle.id,
    variantId: vehicle.variants[0].id,
    finishId: vehicle.finishes[0].id,
    accessoryIds: [],
  };
}

export function isAccessoryCompatible(accessoryId: string, vehicleId: string): boolean {
  const acc = CONFIGURATOR_ACCESSORIES.find((a) => a.id === accessoryId);
  if (!acc) return false;
  return acc.compatibleVehicleIds.includes(vehicleId);
}

export function computeConfigRef(cfg: VehicleConfiguration): string {
  const raw = `${cfg.vehicleId}|${cfg.variantId}|${cfg.finishId}|${[...cfg.accessoryIds].sort().join(',')}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `HRN-CFG-${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

export function validateAndNormalizeConfiguration(
  input: Partial<VehicleConfiguration> | null | undefined
): { configuration: VehicleConfiguration; warnings: string[]; isValid: boolean } {
  const warnings: string[] = [];
  let isValid = true;

  const requestedVehicle = CONFIGURATOR_VEHICLES.find((v) => v.id === input?.vehicleId);
  const vehicle = requestedVehicle ?? CONFIGURATOR_VEHICLES[0];
  if (input?.vehicleId && !requestedVehicle) {
    warnings.push(`Unknown vehicle "${input.vehicleId}" reset to ${vehicle.name}.`);
    isValid = false;
  }

  const requestedVariant = vehicle.variants.find((vr) => vr.id === input?.variantId);
  const variant = requestedVariant ?? vehicle.variants[0];
  if (input?.variantId && !requestedVariant) {
    warnings.push(`Invalid variant "${input.variantId}" reset to ${variant.name}.`);
    isValid = false;
  }

  const requestedFinish = vehicle.finishes.find((f) => f.id === input?.finishId);
  const finish = requestedFinish ?? vehicle.finishes[0];
  if (input?.finishId && !requestedFinish) {
    warnings.push(`Unavailable finish "${input.finishId}" reset to ${finish.name}.`);
    isValid = false;
  }

  const rawAccessories = Array.isArray(input?.accessoryIds) ? input.accessoryIds : [];
  const validAccessoryIds: string[] = [];
  for (const id of rawAccessories) {
    if (typeof id !== 'string') continue;
    if (validAccessoryIds.includes(id)) continue;
    const acc = CONFIGURATOR_ACCESSORIES.find((a) => a.id === id);
    if (!acc) {
      warnings.push(`Unknown accessory "${id}" removed.`);
      isValid = false;
      continue;
    }
    if (!acc.compatibleVehicleIds.includes(vehicle.id)) {
      warnings.push(`${acc.name} is not compatible with ${vehicle.name} and was removed.`);
      isValid = false;
      continue;
    }
    validAccessoryIds.push(id);
  }

  return {
    configuration: {
      vehicleId: vehicle.id,
      variantId: variant.id,
      finishId: finish.id,
      accessoryIds: validAccessoryIds,
    },
    warnings,
    isValid,
  };
}

export function buildConfigurationSummary(
  input: Partial<VehicleConfiguration> | null | undefined
): VehicleConfigurationSummary {
  const { configuration, warnings, isValid } = validateAndNormalizeConfiguration(input);
  const vehicle =
    CONFIGURATOR_VEHICLES.find((v) => v.id === configuration.vehicleId) ??
    CONFIGURATOR_VEHICLES[0];
  const variant =
    vehicle.variants.find((vr) => vr.id === configuration.variantId) ?? vehicle.variants[0];
  const finish =
    vehicle.finishes.find((f) => f.id === configuration.finishId) ?? vehicle.finishes[0];
  const accessories = CONFIGURATOR_ACCESSORIES.filter((a) =>
    configuration.accessoryIds.includes(a.id)
  );

  const verifiedBasePriceInr = variant.priceInr;
  const verifiedAccessoryPriceInr = accessories.reduce(
    (sum, acc) => sum + (acc.priceVerified ? acc.priceInr : 0),
    0
  );
  const accessoriesPricingIncomplete = accessories.some((a) => !a.priceVerified);
  const quotationRequired = accessoriesPricingIncomplete;
  const unverifiedNotes: string[] = [
    'Vehicle inventory stock is confirmed by studio allocation team after hold submission.',
  ];
  if (accessoriesPricingIncomplete) {
    unverifiedNotes.push(
      'Selected accessories show "Price to be announced" — a final studio quotation is required.'
    );
  }

  const savings = calculateCommuteSavings(35, 103, 7);

  return {
    configRef: computeConfigRef(configuration),
    isValid,
    validationWarnings: warnings,
    facts: {
      vehicle,
      variant,
      finish,
      accessories,
      verifiedBasePriceInr,
      verifiedAccessoryPriceInr,
      verifiedSubtotalInr: verifiedBasePriceInr + verifiedAccessoryPriceInr,
    },
    selections: configuration,
    estimates: {
      indicativeEmiMonthly: variant.emiMonthly,
      estimatedThreeYearFuelSavingsInr: savings.threeYearSavings,
      isEstimate: true,
    },
    unverified: {
      accessoriesPricingIncomplete,
      quotationRequired,
      stockAvailabilityUnverified: true,
      unverifiedNotes,
    },
  };
}

export function serializeConfigToSearchParams(cfg: VehicleConfiguration): URLSearchParams {
  const params = new URLSearchParams();
  params.set('model', cfg.vehicleId);
  params.set('variant', cfg.variantId);
  params.set('color', cfg.finishId);
  if (cfg.accessoryIds.length > 0) {
    params.set('acc', cfg.accessoryIds.join(','));
  }
  params.set('config', computeConfigRef(cfg));
  return params;
}

export function parseConfigFromSearchParams(params: {
  get(name: string): string | null;
}): { configuration: VehicleConfiguration; warnings: string[]; isValid: boolean } {
  const accRaw = params.get('acc') || '';
  const accessoryIds = accRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return validateAndNormalizeConfiguration({
    vehicleId: params.get('model') || undefined,
    variantId: params.get('variant') || undefined,
    finishId: params.get('color') || undefined,
    accessoryIds,
  });
}

export function loadSavedConfiguration(): VehicleConfiguration | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<VehicleConfiguration>;
    return validateAndNormalizeConfiguration(parsed).configuration;
  } catch {
    return null;
  }
}

export function saveConfigurationDraft(cfg: VehicleConfiguration): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function clearConfigurationDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CONFIG_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
