export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: string[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: ApiErrorPayload;
  timestamp: string;
}

export interface VehicleVariantDto {
  id: string;
  code: string;
  name: string;
  colorwayName: string;
  colorwayHex: string;
  priceDeltaInr: number;
}

export interface VehicleSpecificationDto {
  specGroup: string;
  specKey: string;
  specValue: string;
}

export interface VehicleSummaryDto {
  id: string;
  slug: string;
  name: string;
  category: string;
  tagline: string;
  basePriceInr: number;
  rangeKm: number;
  topSpeedKmh: number;
  sprint040: string;
}

export interface VehicleDetailDto extends VehicleSummaryDto {
  variants: VehicleVariantDto[];
  specifications: VehicleSpecificationDto[];
}
