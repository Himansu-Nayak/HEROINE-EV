import { ODISHA_DISTRICTS, type ServiceCoverageStatus } from '../../data/odisha';

export type OdishaServiceCategory =
  | 'GENERAL_ENQUIRY'
  | 'TECHNICAL_SUPPORT'
  | 'ROADSIDE_ASSISTANCE'
  | 'BATTERY_ENQUIRY'
  | 'WARRANTY_ENQUIRY'
  | 'VEHICLE_MAINTENANCE'
  | 'SPARE_PARTS_ENQUIRY'
  | 'CHARGING_ASSISTANCE'
  | 'DEALER_ENQUIRY'
  | 'OTHER_SUPPORT';

export type ServiceWorkflowStatus =
  | 'NEW'
  | 'TRIAGED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'WAITING_FOR_CUSTOMER'
  | 'WAITING_FOR_PARTS'
  | 'RESOLVED'
  | 'CLOSED';

const ALLOWED_SERVICE_TRANSITIONS: Record<ServiceWorkflowStatus, ServiceWorkflowStatus[]> = {
  NEW: ['TRIAGED', 'ASSIGNED', 'CLOSED'],
  TRIAGED: ['ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'CLOSED'],
  ASSIGNED: ['IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'WAITING_FOR_PARTS', 'RESOLVED'],
  IN_PROGRESS: ['WAITING_FOR_CUSTOMER', 'WAITING_FOR_PARTS', 'RESOLVED'],
  WAITING_FOR_CUSTOMER: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  WAITING_FOR_PARTS: ['IN_PROGRESS', 'RESOLVED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: [],
};

export function canTransitionServiceStatus(
  from: ServiceWorkflowStatus,
  to: ServiceWorkflowStatus
): boolean {
  if (from === to) return true;
  return ALLOWED_SERVICE_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isValidOdishaPinCode(pin: string): boolean {
  return /^7[5-7]\d{4}$/.test((pin || '').trim());
}

export interface ServiceRoutingDecision {
  ok: true;
  districtId: string;
  districtName: string;
  pinCode: string;
  digitalServiceStatus: 'DIGITAL_SERVICE_AVAILABLE';
  physicalCoverageStatus: ServiceCoverageStatus;
  routingQueue: 'CENTRAL_ODISHA_OPERATIONS_QUEUE' | 'ASSIGNED_DEALER_QUEUE';
  etaAvailable: false;
  notice: string;
}

export function routeOdishaServiceRequest(params: {
  districtId: string;
  pinCode: string;
  category?: OdishaServiceCategory;
}): ServiceRoutingDecision | { ok: false; error: string } {
  const district = ODISHA_DISTRICTS.find(
    (d) =>
      d.id === params.districtId?.trim().toLowerCase() ||
      d.name.toLowerCase() === params.districtId?.trim().toLowerCase()
  );
  if (!district) {
    return { ok: false, error: 'Select a valid Odisha district.' };
  }

  const pin = (params.pinCode || '').trim();
  if (!isValidOdishaPinCode(pin)) {
    return { ok: false, error: 'Enter a valid 6-digit Odisha PIN code (75xxxx–77xxxx).' };
  }

  const hasVerifiedPhysical =
    district.physicalCoverageStatus === 'AUTHORIZED_DEALER_AVAILABLE' ||
    district.physicalCoverageStatus === 'VERIFIED_SERVICE_CENTRE_AVAILABLE' ||
    district.physicalCoverageStatus === 'MOBILE_SERVICE_AVAILABLE';

  return {
    ok: true,
    districtId: district.id,
    districtName: district.name,
    pinCode: pin,
    digitalServiceStatus: district.digitalServiceStatus,
    physicalCoverageStatus: district.physicalCoverageStatus,
    routingQueue: hasVerifiedPhysical
      ? 'ASSIGNED_DEALER_QUEUE'
      : 'CENTRAL_ODISHA_OPERATIONS_QUEUE',
    etaAvailable: false,
    notice: hasVerifiedPhysical
      ? `Routed to verified ${district.name} operations desk.`
      : `Digital request logged in Central Odisha Operations Queue for ${district.name}. Local physical coverage is unverified; no synthetic ETA is provided.`,
  };
}
