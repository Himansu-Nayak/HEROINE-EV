import type { VehicleCategory } from '@/types';

export interface VehicleSpecification {
  acceleration: string;
  range: string;
  rangeNumber: number;
  topSpeed: string;
  topSpeedNumber: number;
  battery: string;
  peakPower: string;
  torque: string;
  chargingTime: string;
  weight: string;
  driveModes: string[];
}

export interface VehicleFinish {
  id: string;
  name: string;
  hex: string;
  ringClass: string;
  image: string;
  hasDedicatedAsset: boolean;
}

export interface VehicleVariant {
  id: string;
  vehicleId: string;
  name: string;
  badge: string;
  priceInr: number;
  priceFormatted: string;
  emiMonthly: string;
  availabilityStatus: 'ALLOCATION_HOLD_OPEN' | 'UNAVAILABLE';
}

export interface VehicleAvailability {
  allocationHoldOpen: boolean;
  statusLabel: string;
  stockVerified: false;
}

export interface Vehicle {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  badge: string;
  category: VehicleCategory;
  accent: 'primary' | 'secondary' | 'neutral';
  priceInr: number;
  priceFormatted: string;
  emiMonthly: string;
  image: string;
  alt: string;
  description: string;
  specs: VehicleSpecification;
  variants: VehicleVariant[];
  finishes: VehicleFinish[];
  availability: VehicleAvailability;
}

export interface VehicleAccessory {
  id: string;
  name: string;
  category: 'charging' | 'safety' | 'touring' | 'connectivity' | 'ergonomics';
  priceInr: number;
  priceVerified: boolean;
  priceFormatted: string;
  badge: string;
  compatibilityNote: string;
  compatibilityConfirmed: boolean;
  compatibleVehicleIds: string[];
  image: string;
  alt: string;
  description: string;
  specs: string[];
}

export interface VehicleConfiguration {
  vehicleId: string;
  variantId: string;
  finishId: string;
  accessoryIds: string[];
}

export interface VehicleConfigurationSummary {
  configRef: string;
  isValid: boolean;
  validationWarnings: string[];
  facts: {
    vehicle: Vehicle;
    variant: VehicleVariant;
    finish: VehicleFinish;
    accessories: VehicleAccessory[];
    verifiedBasePriceInr: number;
    verifiedAccessoryPriceInr: number;
    verifiedSubtotalInr: number;
  };
  selections: VehicleConfiguration;
  estimates: {
    indicativeEmiMonthly: string;
    estimatedThreeYearFuelSavingsInr: number;
    isEstimate: true;
  };
  unverified: {
    accessoriesPricingIncomplete: boolean;
    quotationRequired: boolean;
    stockAvailabilityUnverified: true;
    unverifiedNotes: string[];
  };
}
