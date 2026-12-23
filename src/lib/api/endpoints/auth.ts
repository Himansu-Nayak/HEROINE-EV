import { apiRequest } from '../client';

export interface AuthUserView {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  status: string;
  emailVerified: boolean;
  demo?: boolean;
  roles: string[];
  permissions: string[];
  lastLoginAt?: string | null;
}

export interface SessionView {
  id: string;
  userAgent?: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  current: boolean;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  acceptTerms: boolean;
}

export function registerAccount(payload: RegisterPayload) {
  return apiRequest<null>('/auth/register', { method: 'POST', body: payload });
}

export function verifyEmail(token: string) {
  return apiRequest<null>('/auth/verify-email', { method: 'POST', body: { token } });
}

export function resendVerification(email: string) {
  return apiRequest<null>('/auth/resend-verification', { method: 'POST', body: { email } });
}

export function loginAccount(email: string, password: string) {
  return apiRequest<AuthUserView>('/auth/login', { method: 'POST', body: { email, password } });
}

export function requestLoginOtp(email: string) {
  return apiRequest<null>('/auth/otp/request', { method: 'POST', body: { email } });
}

export function verifyLoginOtp(email: string, otpCode: string) {
  return apiRequest<AuthUserView>('/auth/otp/verify', { method: 'POST', body: { email, otpCode } });
}

export function logoutAccount() {
  return apiRequest<null>('/auth/logout', { method: 'POST' });
}

export function logoutAllSessions() {
  return apiRequest<null>('/auth/logout-all', { method: 'POST' });
}

export function forgotPassword(email: string) {
  return apiRequest<null>('/auth/forgot-password', { method: 'POST', body: { email } });
}

export function resetPassword(token: string, newPassword: string) {
  return apiRequest<null>('/auth/reset-password', {
    method: 'POST',
    body: { token, newPassword },
  });
}

export function acceptInvitation(token: string, password: string) {
  return apiRequest<AuthUserView>('/auth/accept-invitation', {
    method: 'POST',
    body: { token, password },
  });
}

export function fetchCurrentUser() {
  return apiRequest<AuthUserView>('/auth/me');
}

export function fetchActiveSessions() {
  return apiRequest<SessionView[]>('/auth/sessions');
}
