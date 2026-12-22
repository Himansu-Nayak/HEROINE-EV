import { apiRequest } from '../client';
import { ApiClientError } from '../errors';
import { isVerifiedPublicOdishaDealer } from '../../location/odisha-location-policy';

export interface DealerView {
  id: string;
  slug: string;
  name: string;
  city: string;
  address: string;
  phone?: string | null;
  operatingHours: string;
  flagship: boolean;
}

export interface TestRideView {
  id: string;
  passCode: string;
  vehicleSlug: string;
  vehicleName: string;
  variantName: string;
  experienceMode: string;
  city: string;
  locationName: string;
  slotDate: string;
  slotTime: string;
  fullName: string;
  status: string;
  createdAt: string;
}

export interface ReservationView {
  id: string;
  reservationCode: string;
  vehicleSlug: string;
  vehicleName: string;
  colorwaySlug: string;
  city: string;
  fullName: string;
  status: string;
  createdAt: string;
}

export interface CreateInquiryPayload {
  topic: string;
  fullName: string;
  email: string;
  phone?: string;
  city?: string;
  message: string;
}

export interface CreateTestRidePayload {
  vehicleSlug: string;
  variantName: string;
  experienceMode: 'studio' | 'doorstep';
  city: string;
  locationName: string;
  dealerSlug?: string;
  slotDate: string;
  slotTime: string;
  fullName: string;
  phone: string;
  email: string;
}

export interface CreateReservationPayload {
  vehicleSlug: string;
  colorwaySlug: string;
  city: string;
  fullName: string;
  email: string;
  phone: string;
}

export async function fetchDealers(city?: string) {
  const qs = city ? `?city=${encodeURIComponent(city)}` : '';
  const list = await apiRequest<DealerView[]>(`/dealers${qs}`);
  return list.filter(isVerifiedPublicOdishaDealer);
}

export async function fetchDealerBySlug(slug: string) {
  const dealer = await apiRequest<DealerView>(`/dealers/${encodeURIComponent(slug)}`);
  if (!isVerifiedPublicOdishaDealer(dealer)) {
    throw new ApiClientError({
      message: 'Location is not an active verified Odisha HEROINE-EV facility.',
      status: 404,
      code: 'NOT_FOUND',
    });
  }
  return dealer;
}

export function submitInquiry(payload: CreateInquiryPayload) {
  return apiRequest<{ leadId: string; status: string; createdAt: string }>('/inquiries', {
    method: 'POST',
    body: payload,
  });
}

export function createTestRide(payload: CreateTestRidePayload) {
  return apiRequest<TestRideView>('/test-rides', {
    method: 'POST',
    body: payload,
  });
}

export function fetchTestRideByPassCode(passCode: string) {
  return apiRequest<TestRideView>(`/test-rides/pass/${encodeURIComponent(passCode)}`);
}

export function cancelMyTestRide(passCode: string) {
  return apiRequest<TestRideView>(
    `/account/test-rides/${encodeURIComponent(passCode)}/cancel`,
    { method: 'POST' }
  );
}

export function rescheduleMyTestRide(
  passCode: string,
  payload: { slotDate: string; slotTime: string }
) {
  return apiRequest<TestRideView>(
    `/account/test-rides/${encodeURIComponent(passCode)}/reschedule`,
    { method: 'POST', body: payload }
  );
}

export function createReservation(payload: CreateReservationPayload) {
  return apiRequest<ReservationView>('/reservations', {
    method: 'POST',
    body: payload,
  });
}

export function fetchMyTestRides() {
  return apiRequest<TestRideView[]>('/account/test-rides');
}

export function fetchMyReservations() {
  return apiRequest<ReservationView[]>('/account/reservations');
}
