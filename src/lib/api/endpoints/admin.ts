import { apiRequest } from '../client';

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export interface AuditLogView {
  id: string;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  requestId?: string | null;
  summary?: string | null;
  createdAt: string;
}

export interface DashboardSummaryView {
  totalLeads: number;
  newLeads: number;
  contactedLeads: number;
  qualifiedLeads: number;
  followUpLeads: number;
  convertedLeads: number;
  lostLeads: number;
  upcomingTestRides: number;
  completedTestRides: number;
  heldReservations: number;
  confirmedReservations: number;
  expiredReservations: number;
  activeDealers: number;
  totalDealers: number;
  pendingNotifications: number;
  failedNotifications: number;
  recentAuditLogs: AuditLogView[];
}

export interface StaffMemberView {
  id: string;
  fullName: string;
  email: string;
}

export interface LeadAdminView {
  id: string;
  source: string;
  topic: string;
  fullName: string;
  email: string;
  phone?: string | null;
  city?: string | null;
  message?: string | null;
  status: string;
  assignedToUserId?: string | null;
  interestedVehicleSlug?: string | null;
  notesCount: number;
  lastActivityAt?: string | null;
  createdAt: string;
}

export interface LeadNoteView {
  id: string;
  leadId: string;
  authorId?: string | null;
  authorName: string;
  noteType: string;
  content: string;
  createdAt: string;
}

export interface LeadDetailView {
  lead: LeadAdminView;
  notes: LeadNoteView[];
}

export interface DealerAdminView {
  id: string;
  slug: string;
  name: string;
  city: string;
  address: string;
  phone?: string | null;
  operatingHours: string;
  flagship: boolean;
  active: boolean;
}

export interface TestRideAdminView {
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

export interface ReservationAdminView {
  id: string;
  reservationCode: string;
  vehicleSlug: string;
  vehicleName: string;
  colorwaySlug: string;
  city: string;
  fullName: string;
  status: string;
  holdExpiresAt?: string | null;
  createdAt: string;
}

export interface NotificationEventView {
  id: string;
  eventType: string;
  channel: string;
  recipient: string;
  entityType: string;
  entityId: string;
  payloadJson: string;
  status: string;
  attemptCount: number;
  maxAttempts?: number;
  lastAttemptAt?: string | null;
  nextRetryAt?: string | null;
  failureReason?: string | null;
  providerName?: string | null;
  providerMessageId?: string | null;
  deliveredAt?: string | null;
  createdAt: string;
  processedAt?: string | null;
}

export interface NotificationMetricsResponse {
  metrics: {
    sessionCreated: number;
    sessionDelivered: number;
    sessionFailed: number;
    sessionRetries: number;
    avgDeliveryLatencyMs: number;
    expiredReservationsProcessed: number;
    pendingQueueSize: number;
    processingQueueSize: number;
    totalDelivered: number;
    totalFailed: number;
    totalNotConfigured: number;
  };
  providerConfigured: Record<string, boolean>;
}

function buildQuery(params: Record<string, string | number | boolean | undefined>) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function fetchAdminDashboardSummary() {
  return apiRequest<DashboardSummaryView>('/admin/dashboard/summary');
}

export function fetchAdminStaff() {
  return apiRequest<StaffMemberView[]>('/admin/staff');
}

export function fetchAdminLeadsPaged(params: { status?: string; q?: string; page?: number; size?: number } = {}) {
  return apiRequest<PageResponse<LeadAdminView>>(`/admin/leads/paged${buildQuery(params)}`);
}

export function fetchAdminLeadDetail(id: string) {
  return apiRequest<LeadDetailView>(`/admin/leads/${encodeURIComponent(id)}`);
}

export function updateAdminLeadStatus(id: string, status: string) {
  return apiRequest<LeadAdminView>(`/admin/leads/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

export function assignAdminLead(id: string, assigneeUserId: string | null) {
  return apiRequest<LeadAdminView>(`/admin/leads/${encodeURIComponent(id)}/assign`, {
    method: 'PATCH',
    body: { assigneeUserId },
  });
}

export function addAdminLeadNote(id: string, noteType: string, content: string) {
  return apiRequest<LeadNoteView>(`/admin/leads/${encodeURIComponent(id)}/notes`, {
    method: 'POST',
    body: { noteType, content },
  });
}

export function fetchAdminDealers(params: { city?: string; active?: boolean; q?: string } = {}) {
  return apiRequest<DealerAdminView[]>(`/admin/dealers${buildQuery(params)}`);
}

export function fetchAdminDealerById(id: string) {
  return apiRequest<DealerAdminView>(`/admin/dealers/${encodeURIComponent(id)}`);
}

export function createAdminDealer(payload: {
  slug: string;
  name: string;
  city: string;
  address: string;
  phone?: string;
  operatingHours: string;
  flagship: boolean;
}) {
  return apiRequest<DealerAdminView>('/admin/dealers', {
    method: 'POST',
    body: payload,
  });
}

export function updateAdminDealer(
  id: string,
  payload: {
    name: string;
    city: string;
    address: string;
    phone?: string;
    operatingHours: string;
    flagship: boolean;
    active: boolean;
  }
) {
  return apiRequest<DealerAdminView>(`/admin/dealers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  });
}

export function updateAdminDealerStatus(id: string, active: boolean) {
  return apiRequest<DealerAdminView>(`/admin/dealers/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { active },
  });
}

export function fetchAdminTestRidesPaged(params: { status?: string; q?: string; page?: number; size?: number } = {}) {
  return apiRequest<PageResponse<TestRideAdminView>>(`/admin/test-rides/paged${buildQuery(params)}`);
}

export function updateAdminTestRideStatus(id: string, status: string) {
  return apiRequest<TestRideAdminView>(`/admin/test-rides/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

export function fetchAdminReservationsPaged(params: { status?: string; q?: string; page?: number; size?: number } = {}) {
  return apiRequest<PageResponse<ReservationAdminView>>(`/admin/reservations/paged${buildQuery(params)}`);
}

export function updateAdminReservationStatus(id: string, status: string) {
  return apiRequest<ReservationAdminView>(`/admin/reservations/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

export function expireOverdueReservations() {
  return apiRequest<{ expiredCount: number }>('/admin/reservations/expire-overdue', {
    method: 'POST',
  });
}

export function fetchAdminNotificationsPaged(params: { status?: string; channel?: string; q?: string; page?: number; size?: number } = {}) {
  return apiRequest<PageResponse<NotificationEventView>>(`/admin/notifications/paged${buildQuery(params)}`);
}

export function fetchAdminNotificationMetrics() {
  return apiRequest<NotificationMetricsResponse>('/admin/notifications/metrics');
}

export function retryAdminNotification(id: string) {
  return apiRequest<NotificationEventView>(`/admin/notifications/${encodeURIComponent(id)}/retry`, {
    method: 'POST',
  });
}

export function fetchAdminAuditLogs(params: { entityType?: string; page?: number; size?: number } = {}) {
  return apiRequest<PageResponse<AuditLogView>>(`/admin/audit-logs/paged${buildQuery(params)}`);
}

export interface AdminUserView {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  status: string;
  emailVerified: boolean;
  roles: string[];
  permissions: string[];
  lastLoginAt?: string | null;
}

export function fetchAdminUsers() {
  return apiRequest<AdminUserView[]>('/admin/users');
}

export function updateAdminUserStatus(id: string, status: 'ACTIVE' | 'SUSPENDED' | 'DISABLED') {
  return apiRequest<AdminUserView>(`/admin/users/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

export interface AdminVehicleView {
  id: string;
  slug: string;
  name: string;
  category: string;
  tagline: string;
  basePriceInr: number;
  rangeKm: number;
  topSpeedKmh: number;
  sprint040: string;
  active: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface CreateAdminVehiclePayload {
  slug: string;
  name: string;
  category: string;
  tagline: string;
  basePriceInr: number;
  rangeKm: number;
  topSpeedKmh: number;
  sprint040: string;
}

export type UpdateAdminVehiclePayload = Omit<CreateAdminVehiclePayload, 'slug'>;

export function fetchAdminVehicles() {
  return apiRequest<AdminVehicleView[]>('/admin/vehicles');
}

export function createAdminVehicle(payload: CreateAdminVehiclePayload) {
  return apiRequest<AdminVehicleView>('/admin/vehicles', { method: 'POST', body: payload });
}

export function updateAdminVehicle(id: string, payload: UpdateAdminVehiclePayload) {
  return apiRequest<AdminVehicleView>(`/admin/vehicles/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  });
}

export function updateAdminVehicleStatus(id: string, active: boolean) {
  return apiRequest<AdminVehicleView>(`/admin/vehicles/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { active },
  });
}

export interface AdminInventoryView {
  id: string;
  dealerId: string;
  dealerName: string;
  dealerCity: string;
  vehicleId: string;
  vehicleSlug: string;
  vehicleName: string;
  colorwaySlug: string;
  availableQty: number;
  reservedQty: number;
  status: string;
  version: number;
  updatedAt?: string | null;
}

export interface InventoryMovementView {
  id: string;
  inventoryId: string;
  deltaAvailable: number;
  deltaReserved: number;
  reason: string;
  actorUserId?: string | null;
  createdAt: string;
}

export function fetchAdminInventory() {
  return apiRequest<AdminInventoryView[]>('/admin/inventory');
}

export function fetchInventoryMovements(id: string) {
  return apiRequest<InventoryMovementView[]>(`/admin/inventory/${encodeURIComponent(id)}/movements`);
}

export function createAdminInventory(payload: {
  dealerId: string;
  vehicleId: string;
  colorwaySlug: string;
  availableQty: number;
  reason?: string;
}) {
  return apiRequest<AdminInventoryView>('/admin/inventory', { method: 'POST', body: payload });
}

export function adjustAdminInventory(id: string, payload: { deltaAvailable: number; reason: string }) {
  return apiRequest<AdminInventoryView>(`/admin/inventory/${encodeURIComponent(id)}/adjust`, {
    method: 'POST',
    body: payload,
  });
}

export function updateAdminInventoryStatus(id: string, status: string) {
  return apiRequest<AdminInventoryView>(`/admin/inventory/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

export interface RoleView {
  id: string;
  code: string;
  name: string;
  description?: string | null;
}

export interface InviteUserPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  roleCodes: string[];
  dealerId?: string;
  distributorId?: string;
}

export interface UpdateUserRolesPayload {
  roleCodes: string[];
  dealerId?: string;
  distributorId?: string;
}

export function fetchAdminRoles() {
  return apiRequest<RoleView[]>('/admin/roles');
}

export function inviteAdminUser(payload: InviteUserPayload) {
  return apiRequest<import('./auth').AuthUserView>('/admin/users/invitations', {
    method: 'POST',
    body: payload,
  });
}

export function updateAdminUserRoles(id: string, payload: UpdateUserRolesPayload) {
  return apiRequest<import('./auth').AuthUserView>(`/admin/users/${encodeURIComponent(id)}/roles`, {
    method: 'PATCH',
    body: payload,
  });
}

export function resendAdminInvitation(id: string) {
  return apiRequest<null>(`/admin/users/${encodeURIComponent(id)}/resend-invitation`, {
    method: 'POST',
  });
}

export function revokeAdminUserSessions(id: string) {
  return apiRequest<null>(`/admin/users/${encodeURIComponent(id)}/revoke-sessions`, {
    method: 'POST',
  });
}

export function fetchAdminUserAudit(id: string) {
  return apiRequest<AuditLogView[]>(`/admin/users/${encodeURIComponent(id)}/audit`);
}
