export type EnterpriseRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'OPERATIONS_MANAGER'
  | 'SALES_MANAGER'
  | 'DEALER_OWNER'
  | 'DEALER_ADMIN'
  | 'DEALER_MANAGER'
  | 'DEALER_SALES_EXECUTIVE'
  | 'SERVICE_MANAGER'
  | 'SERVICE_ADVISOR'
  | 'SUPPORT_AGENT'
  | 'AUDITOR'
  | 'CUSTOMER';

export type EnterprisePermission =
  | 'GLOBAL_DEALER_SCOPE'
  | 'CRM_READ'
  | 'CRM_WRITE'
  | 'RESERVATION_READ'
  | 'RESERVATION_OPERATE'
  | 'DEALER_MANAGE'
  | 'INVENTORY_READ'
  | 'INVENTORY_ADJUST'
  | 'SERVICE_READ'
  | 'SERVICE_WRITE'
  | 'ANALYTICS_READ'
  | 'AUDIT_READ'
  | 'PII_UNMASKED_READ';

const ROLE_PERMISSIONS: Record<EnterpriseRole, EnterprisePermission[]> = {
  SUPER_ADMIN: [
    'GLOBAL_DEALER_SCOPE',
    'CRM_READ',
    'CRM_WRITE',
    'RESERVATION_READ',
    'RESERVATION_OPERATE',
    'DEALER_MANAGE',
    'INVENTORY_READ',
    'INVENTORY_ADJUST',
    'SERVICE_READ',
    'SERVICE_WRITE',
    'ANALYTICS_READ',
    'AUDIT_READ',
    'PII_UNMASKED_READ',
  ],
  ADMIN: [
    'GLOBAL_DEALER_SCOPE',
    'CRM_READ',
    'CRM_WRITE',
    'RESERVATION_READ',
    'RESERVATION_OPERATE',
    'DEALER_MANAGE',
    'INVENTORY_READ',
    'INVENTORY_ADJUST',
    'SERVICE_READ',
    'SERVICE_WRITE',
    'ANALYTICS_READ',
    'AUDIT_READ',
    'PII_UNMASKED_READ',
  ],
  OPERATIONS_MANAGER: [
    'GLOBAL_DEALER_SCOPE',
    'CRM_READ',
    'RESERVATION_READ',
    'RESERVATION_OPERATE',
    'INVENTORY_READ',
    'INVENTORY_ADJUST',
    'SERVICE_READ',
    'SERVICE_WRITE',
    'ANALYTICS_READ',
    'AUDIT_READ',
  ],
  SALES_MANAGER: [
    'GLOBAL_DEALER_SCOPE',
    'CRM_READ',
    'CRM_WRITE',
    'RESERVATION_READ',
    'RESERVATION_OPERATE',
    'INVENTORY_READ',
    'SERVICE_READ',
    'ANALYTICS_READ',
  ],
  DEALER_OWNER: [
    'CRM_READ',
    'CRM_WRITE',
    'RESERVATION_READ',
    'RESERVATION_OPERATE',
    'INVENTORY_READ',
    'INVENTORY_ADJUST',
    'SERVICE_READ',
    'SERVICE_WRITE',
    'ANALYTICS_READ',
  ],
  DEALER_ADMIN: [
    'CRM_READ',
    'CRM_WRITE',
    'RESERVATION_READ',
    'RESERVATION_OPERATE',
    'INVENTORY_READ',
    'INVENTORY_ADJUST',
    'SERVICE_READ',
    'SERVICE_WRITE',
    'ANALYTICS_READ',
  ],
  DEALER_MANAGER: [
    'CRM_READ',
    'CRM_WRITE',
    'RESERVATION_READ',
    'RESERVATION_OPERATE',
    'INVENTORY_READ',
    'SERVICE_READ',
    'SERVICE_WRITE',
  ],
  DEALER_SALES_EXECUTIVE: ['CRM_READ', 'CRM_WRITE', 'RESERVATION_READ', 'INVENTORY_READ'],
  SERVICE_MANAGER: ['RESERVATION_READ', 'INVENTORY_READ', 'SERVICE_READ', 'SERVICE_WRITE'],
  SERVICE_ADVISOR: ['SERVICE_READ', 'SERVICE_WRITE'],
  SUPPORT_AGENT: ['GLOBAL_DEALER_SCOPE', 'CRM_READ', 'RESERVATION_READ', 'SERVICE_READ', 'SERVICE_WRITE'],
  AUDITOR: [
    'GLOBAL_DEALER_SCOPE',
    'CRM_READ',
    'RESERVATION_READ',
    'INVENTORY_READ',
    'SERVICE_READ',
    'ANALYTICS_READ',
    'AUDIT_READ',
  ],
  CUSTOMER: [],
};

export interface StaffAccessPrincipal {
  userId: string;
  roles: string[];
  dealerId?: string | null;
}

export function hasPermission(roles: string[], permission: EnterprisePermission): boolean {
  for (const r of roles) {
    const perms = ROLE_PERMISSIONS[r as EnterpriseRole];
    if (perms && perms.includes(permission)) return true;
  }
  return false;
}

export function canAccessDealerRecord(
  principal: StaffAccessPrincipal,
  recordDealerId: string | null | undefined
): boolean {
  if (hasPermission(principal.roles, 'GLOBAL_DEALER_SCOPE')) {
    return true;
  }
  if (!principal.dealerId || !recordDealerId) {
    return false;
  }
  return principal.dealerId === recordDealerId;
}

export function canAccessCustomerRecord(
  principal: StaffAccessPrincipal,
  recordUserId: string | null | undefined
): boolean {
  if (hasPermission(principal.roles, 'GLOBAL_DEALER_SCOPE')) {
    return true;
  }
  if (!principal.userId || !recordUserId) {
    return false;
  }
  return principal.userId === recordUserId;
}

/**
 * Manual UI/dealer payment status overrides are strictly forbidden.
 * Only verified server-side gateway webhooks (Phase 21) may settle payments.
 */
export function canManuallyMarkReservationPaid(): false {
  return false;
}

export function maskEmail(email: string): string {
  const trimmed = (email || '').trim();
  const at = trimmed.indexOf('@');
  if (at <= 1) return '***';
  return `${trimmed[0]}***${trimmed.slice(at)}`;
}

export function maskPhone(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `******${digits.slice(-4)}`;
}
