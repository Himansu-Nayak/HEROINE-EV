export type VehicleCategory = 'performance' | 'touring' | 'urban';

export interface VehicleColorway {
  id: string;
  name: string;
  hex: string;
  ringClass: string;
  image?: string;
}

export interface VehicleModel {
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
  specs: {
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
  };
  colorways: VehicleColorway[];
}

export interface AccessoryItem {
  id: string;
  name: string;
  category: 'charging' | 'safety' | 'touring' | 'connectivity' | 'ergonomics';
  priceInr: number;
  priceFormatted: string;
  badge: string;
  compatibility: string;
  image: string;
  alt: string;
  description: string;
  specs: string[];
}

export interface ExperienceStudio {
  id: string;
  slug: string;
  name: string;
  city: string;
  pinCode: string;
  address: string;
  isDemoLocation: boolean;
  isFlagship?: boolean;
  hours: string;
  phone: string;
  coordinates: { x: number; y: number };
  fleetAvailable: string[];
  amenities: string[];
  fastSwapBays: number;
}

export interface ChargingNetworkHub {
  id: string;
  name: string;
  area: string;
  city: string;
  type: 'swap' | 'hypercharger' | 'hybrid';
  status: 'OPERATIONAL' | 'HIGH DEMAND' | 'MAINTENANCE';
  baysAvailable: number;
  baysTotal: number;
  powerRating: string;
  swapTime: string;
  coordinates: { x: number; y: number };
  isDemoLocation: boolean;
}

export interface ServiceCentre {
  id: string;
  name: string;
  city: string;
  address: string;
  bayCount: number;
  mobileVanAvailable: boolean;
  rating: string;
  nextSlot: string;
  isDemoLocation: boolean;
}

export interface NewsArticle {
  id: string;
  slug: string;
  category: 'INFRASTRUCTURE' | 'ENGINEERING' | 'CORPORATE' | 'TELEMETRY';
  date: string;
  readTime: string;
  title: string;
  excerpt: string;
  image: string;
  featured?: boolean;
}

export interface CareerRole {
  id: string;
  title: string;
  department: 'Powertrain & Battery' | 'HEROINE OS & Firmware' | 'Industrial Design' | 'Charging Network Ops';
  location: string;
  type: string;
  level: string;
  summary: string;
}
