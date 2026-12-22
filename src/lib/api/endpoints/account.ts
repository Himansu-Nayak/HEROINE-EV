import { apiRequest } from '../client';

export interface CustomerProfileView {
  userId: string;
  customerId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone?: string | null;
  preferredCity?: string | null;
  status: string;
  emailVerified: boolean;
}

export function fetchCustomerProfile() {
  return apiRequest<CustomerProfileView>('/account/profile');
}

export function updateCustomerProfile(payload: {
  firstName: string;
  lastName: string;
  phone?: string;
  preferredCity?: string;
}) {
  return apiRequest<CustomerProfileView>('/account/profile', { method: 'PUT', body: payload });
}

export function changeCustomerPassword(currentPassword: string, newPassword: string) {
  return apiRequest<null>('/account/password', {
    method: 'PUT',
    body: { currentPassword, newPassword },
  });
}

export interface CommunicationPreferencesView {
  emailUpdates: boolean;
  whatsappUpdates: boolean;
  smsUpdates: boolean;
  essentialTransactional: boolean;
  updatedAt?: string | null;
}

export function fetchCustomerPreferences() {
  return apiRequest<CommunicationPreferencesView>('/account/preferences');
}

export function updateCustomerPreferences(payload: {
  emailUpdates: boolean;
  whatsappUpdates: boolean;
  smsUpdates: boolean;
}) {
  return apiRequest<CommunicationPreferencesView>('/account/preferences', {
    method: 'PUT',
    body: payload,
  });
}
