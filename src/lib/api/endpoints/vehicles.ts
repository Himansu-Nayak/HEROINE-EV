import { apiRequest } from '../client';
import type { VehicleDetailDto, VehicleSummaryDto } from '../types';

export function fetchVehicles() {
  return apiRequest<VehicleSummaryDto[]>('/vehicles');
}

export function fetchVehicleBySlug(slug: string) {
  return apiRequest<VehicleDetailDto>(`/vehicles/${encodeURIComponent(slug)}`);
}
