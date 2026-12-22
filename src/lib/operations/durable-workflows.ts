import { createHash, randomInt, randomUUID } from 'node:crypto';
import {
  assertDurablePersistenceReady,
  isPostgresConfigured,
  withPgTransaction,
  type PgQueryable,
} from '../email/pg-pool';
import { enqueueOutboxNotification } from '../email/outbox-service';
import { maskEmail } from '../email/email-validators';
import { canTransitionServiceStatus, type ServiceWorkflowStatus } from './service-routing';

export type ReservationHoldStatus =
  | 'CONFIGURATION_CREATED'
  | 'RESERVATION_REQUESTED'
  | 'HELD'
  | 'CONFIRMED'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_CAPTURED'
  | 'CANCELLED'
  | 'EXPIRED';

export type TestRideStatus = 'SCHEDULED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export interface ReservationHoldRecord {
  id: string;
  reservationCode: string;
  emailHash: string;
  emailMasked: string;
  vehicleSlug: string;
  variantId: string;
  colorwaySlug: string;
  configRef: string;
  city: string;
  status: ReservationHoldStatus;
  verifiedBasePriceInr: number | null;
  quotationRequired: boolean;
  expiresAt: number;
  version: number;
  activeLockKey: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface TestRideRecord {
  id: string;
  passCode: string;
  emailHash: string;
  emailMasked: string;
  vehicleSlug: string;
  city: string;
  slotDate: string;
  slotTime: string;
  status: TestRideStatus;
  version: number;
  activeLockKey: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface ServiceTicketRecord {
  id: string;
  ticketCode: string;
  emailHash: string | null;
  districtId: string;
  districtName: string;
  pinCode: string;
  routingQueue: string;
  physicalCoverageStatus: string;
  etaAvailable: boolean;
  workflowStatus: ServiceWorkflowStatus;
  priority: string;
  assignedTo: string | null;
  version: number;
  createdAt: number;
  updatedAt: number;
}

const memoryReservations = new Map<string, ReservationHoldRecord>();
const memoryTestRides = new Map<string, TestRideRecord>();
const memoryServiceTickets = new Map<string, ServiceTicketRecord>();
const memoryAuditHistory: Array<{
  id: string;
  entityType: string;
  entityCode: string;
  fromStatus: string | null;
  toStatus: string;
  actorScope: string;
  reason: string | null;
  correlationId: string | null;
  createdAt: number;
}> = [];

const MAX_IN_MEMORY_WORKFLOW_RECORDS = 5000;
const MAX_IN_MEMORY_AUDIT_RECORDS = 10_000;

function enforceMapBound<T>(
  map: Map<string, T>,
  maxEntries: number,
  terminalStatuses: ReadonlySet<string>,
  getStatus: (value: T) => string
): void {
  if (map.size < maxEntries) return;
  for (const [key, value] of map) {
    if (map.size < maxEntries) break;
    if (terminalStatuses.has(getStatus(value))) map.delete(key);
  }
  while (map.size >= maxEntries) {
    const firstKey = map.keys().next().value;
    if (firstKey === undefined) break;
    map.delete(firstKey);
  }
}

const RESERVATION_TERMINAL_STATUSES = new Set(['CANCELLED', 'EXPIRED']);
const TEST_RIDE_TERMINAL_STATUSES = new Set(['COMPLETED', 'CANCELLED', 'NO_SHOW']);
const SERVICE_TICKET_TERMINAL_STATUSES = new Set(['RESOLVED', 'CLOSED']);

const RESERVATION_TRANSITIONS: Record<ReservationHoldStatus, ReservationHoldStatus[]> = {
  CONFIGURATION_CREATED: ['RESERVATION_REQUESTED', 'HELD', 'CANCELLED', 'EXPIRED'],
  RESERVATION_REQUESTED: ['HELD', 'CANCELLED', 'EXPIRED'],
  HELD: ['CONFIRMED', 'PAYMENT_PENDING', 'CANCELLED', 'EXPIRED'],
  PAYMENT_PENDING: ['PAYMENT_CAPTURED', 'CONFIRMED', 'CANCELLED', 'EXPIRED'],
  PAYMENT_CAPTURED: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['CANCELLED'],
  CANCELLED: [],
  EXPIRED: [],
};

const TEST_RIDE_TRANSITIONS: Record<TestRideStatus, TestRideStatus[]> = {
  SCHEDULED: ['CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
  CONFIRMED: ['COMPLETED', 'CANCELLED', 'NO_SHOW'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

function hashScope(value: string): string {
  return createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}

function isUniqueViolation(err: unknown): boolean {
  return Boolean(
    err &&
      typeof err === 'object' &&
      'code' in err &&
      (err as { code?: string }).code === '23505'
  );
}

async function appendAudit(
  params: {
    entityType: string;
    entityCode: string;
    fromStatus: string | null;
    toStatus: string;
    actorScope: string;
    reason?: string;
    correlationId?: string;
    nowMs: number;
  },
  txClient?: PgQueryable
) {
  const id = randomUUID();
  if (isPostgresConfigured() && txClient) {
    await txClient.query(
      `INSERT INTO workflow_audit_history
        (id, entity_type, entity_code, from_status, to_status, actor_scope, reason, correlation_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        id,
        params.entityType,
        params.entityCode,
        params.fromStatus,
        params.toStatus,
        params.actorScope,
        params.reason ?? null,
        params.correlationId ?? null,
        new Date(params.nowMs).toISOString(),
      ]
    );
    return;
  }

  memoryAuditHistory.push({
    id,
    entityType: params.entityType,
    entityCode: params.entityCode,
    fromStatus: params.fromStatus,
    toStatus: params.toStatus,
    actorScope: params.actorScope,
    reason: params.reason ?? null,
    correlationId: params.correlationId ?? null,
    createdAt: params.nowMs,
  });
  if (memoryAuditHistory.length > MAX_IN_MEMORY_AUDIT_RECORDS) {
    memoryAuditHistory.splice(0, memoryAuditHistory.length - MAX_IN_MEMORY_AUDIT_RECORDS);
  }
}

export async function createDurableReservationHold(params: {
  email: string;
  fullName: string;
  city: string;
  vehicleSlug: string;
  variantId: string;
  colorwaySlug: string;
  configRef: string;
  verifiedBasePriceInr: number | null;
  quotationRequired: boolean;
  correlationId?: string;
  holdTtlMs?: number;
  nowMs?: number;
}): Promise<
  | { ok: true; reservationCode: string; expiresAt: string; status: ReservationHoldStatus }
  | { ok: false; conflict: boolean; error: string }
> {
  assertDurablePersistenceReady();
  const now = params.nowMs ?? Date.now();
  const expiresAtMs = now + (params.holdTtlMs ?? 48 * 60 * 60 * 1000);
  const emailHash = hashScope(params.email);
  const emailMasked = maskEmail(params.email);
  const activeLockKey = `${emailHash.slice(0, 24)}::${params.vehicleSlug}::${params.colorwaySlug}`;
  const reservationCode = `RES-${randomInt(100000, 1000000)}`;
  const id = randomUUID();

  if (isPostgresConfigured()) {
    try {
      await withPgTransaction(async (client) => {
        await client.query(
          `INSERT INTO api_reservation_holds
            (id, reservation_code, email_hash, email_masked, vehicle_slug, variant_id, colorway_slug, config_ref, city, status, verified_base_price_inr, quotation_required, expires_at, version, active_lock_key, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'HELD', $10, $11, $12, 0, $13, $14, $14)`,
          [
            id,
            reservationCode,
            emailHash,
            emailMasked,
            params.vehicleSlug,
            params.variantId,
            params.colorwaySlug,
            params.configRef,
            params.city,
            params.verifiedBasePriceInr,
            params.quotationRequired,
            new Date(expiresAtMs).toISOString(),
            activeLockKey,
            new Date(now).toISOString(),
          ]
        );

        await appendAudit(
          {
            entityType: 'RESERVATION',
            entityCode: reservationCode,
            fromStatus: 'CONFIGURATION_CREATED',
            toStatus: 'HELD',
            actorScope: emailMasked,
            reason: 'Customer allocation hold created',
            correlationId: params.correlationId,
            nowMs: now,
          },
          client
        );

        await enqueueOutboxNotification(
          {
            eventType: 'RESERVATION_HELD',
            templateId: 'reservation-confirmation',
            to: params.email,
            idempotencyKey: `reservation:${reservationCode}`,
            data: {
              reservationCode,
              fullName: params.fullName,
              modelId: params.vehicleSlug,
              colorway: params.colorwaySlug,
              city: params.city,
            },
            nowMs: now,
          },
          client
        );
      });

      return {
        ok: true,
        reservationCode,
        expiresAt: new Date(expiresAtMs).toISOString(),
        status: 'HELD',
      };
    } catch (err) {
      if (isUniqueViolation(err)) {
        return {
          ok: false,
          conflict: true,
          error: 'An active allocation hold already exists for this email and configuration.',
        };
      }
      throw err;
    }
  }

  for (const existing of memoryReservations.values()) {
    if (existing.activeLockKey === activeLockKey) {
      return {
        ok: false,
        conflict: true,
        error: `An active allocation hold (${existing.reservationCode}) already exists for this email and configuration.`,
      };
    }
  }

  enforceMapBound(
    memoryReservations,
    MAX_IN_MEMORY_WORKFLOW_RECORDS,
    RESERVATION_TERMINAL_STATUSES,
    (record) => record.status
  );
  memoryReservations.set(reservationCode, {
    id,
    reservationCode,
    emailHash,
    emailMasked,
    vehicleSlug: params.vehicleSlug,
    variantId: params.variantId,
    colorwaySlug: params.colorwaySlug,
    configRef: params.configRef,
    city: params.city,
    status: 'HELD',
    verifiedBasePriceInr: params.verifiedBasePriceInr,
    quotationRequired: params.quotationRequired,
    expiresAt: expiresAtMs,
    version: 0,
    activeLockKey,
    createdAt: now,
    updatedAt: now,
  });

  await appendAudit({
    entityType: 'RESERVATION',
    entityCode: reservationCode,
    fromStatus: 'CONFIGURATION_CREATED',
    toStatus: 'HELD',
    actorScope: emailMasked,
    reason: 'Customer allocation hold created',
    correlationId: params.correlationId,
    nowMs: now,
  });

  await enqueueOutboxNotification({
    eventType: 'RESERVATION_HELD',
    templateId: 'reservation-confirmation',
    to: params.email,
    idempotencyKey: `reservation:${reservationCode}`,
    data: {
      reservationCode,
      fullName: params.fullName,
      modelId: params.vehicleSlug,
      colorway: params.colorwaySlug,
      city: params.city,
    },
    nowMs: now,
  });

  return {
    ok: true,
    reservationCode,
    expiresAt: new Date(expiresAtMs).toISOString(),
    status: 'HELD',
  };
}

export async function transitionReservationStatus(params: {
  reservationCode: string;
  toStatus: ReservationHoldStatus;
  actorScope: string;
  reason?: string;
  correlationId?: string;
  nowMs?: number;
}): Promise<{ ok: boolean; status?: ReservationHoldStatus; error?: string }> {
  assertDurablePersistenceReady();
  const now = params.nowMs ?? Date.now();
  const clearsLock = params.toStatus === 'CANCELLED' || params.toStatus === 'EXPIRED';

  if (isPostgresConfigured()) {
    return withPgTransaction(async (client) => {
      const sel = await client.query<{
        status: ReservationHoldStatus;
        version: number;
      }>(
        `SELECT status, version FROM api_reservation_holds WHERE reservation_code = $1 FOR UPDATE`,
        [params.reservationCode]
      );
      const row = sel.rows[0];
      if (!row) return { ok: false, error: 'Reservation not found' };
      if (!RESERVATION_TRANSITIONS[row.status].includes(params.toStatus)) {
        return {
          ok: false,
          error: `Illegal reservation transition from ${row.status} to ${params.toStatus}`,
        };
      }
      const upd = await client.query(
        `UPDATE api_reservation_holds
         SET status = $1,
             version = version + 1,
             active_lock_key = CASE WHEN $2 THEN NULL ELSE active_lock_key END,
             updated_at = $3
         WHERE reservation_code = $4 AND version = $5`,
        [params.toStatus, clearsLock, new Date(now).toISOString(), params.reservationCode, row.version]
      );
      if (upd.rowCount === 0) {
        return { ok: false, error: 'Concurrent modification detected' };
      }
      await appendAudit(
        {
          entityType: 'RESERVATION',
          entityCode: params.reservationCode,
          fromStatus: row.status,
          toStatus: params.toStatus,
          actorScope: params.actorScope,
          reason: params.reason,
          correlationId: params.correlationId,
          nowMs: now,
        },
        client
      );
      return { ok: true, status: params.toStatus };
    });
  }

  const rec = memoryReservations.get(params.reservationCode);
  if (!rec) return { ok: false, error: 'Reservation not found' };
  if (!RESERVATION_TRANSITIONS[rec.status].includes(params.toStatus)) {
    return {
      ok: false,
      error: `Illegal reservation transition from ${rec.status} to ${params.toStatus}`,
    };
  }
  const prev = rec.status;
  rec.status = params.toStatus;
  rec.version += 1;
  if (clearsLock) rec.activeLockKey = null;
  rec.updatedAt = now;
  await appendAudit({
    entityType: 'RESERVATION',
    entityCode: params.reservationCode,
    fromStatus: prev,
    toStatus: params.toStatus,
    actorScope: params.actorScope,
    reason: params.reason,
    correlationId: params.correlationId,
    nowMs: now,
  });
  return { ok: true, status: params.toStatus };
}

export async function expireOverdueReservationHolds(nowMs?: number): Promise<number> {
  assertDurablePersistenceReady();
  const now = nowMs ?? Date.now();
  if (isPostgresConfigured()) {
    return withPgTransaction(async (client) => {
      const res = await client.query<{ reservation_code: string; status: string }>(
        `UPDATE api_reservation_holds
         SET status = 'EXPIRED', active_lock_key = NULL, version = version + 1, updated_at = $1
         WHERE status IN ('RESERVATION_REQUESTED', 'HELD') AND expires_at <= $1
         RETURNING reservation_code, status`,
        [new Date(now).toISOString()]
      );
      for (const row of res.rows) {
        await appendAudit(
          {
            entityType: 'RESERVATION',
            entityCode: row.reservation_code,
            fromStatus: 'HELD',
            toStatus: 'EXPIRED',
            actorScope: 'SYSTEM_EXPIRY',
            reason: 'Hold TTL expired',
            nowMs: now,
          },
          client
        );
      }
      return res.rowCount ?? res.rows.length;
    });
  }

  let expired = 0;
  for (const rec of memoryReservations.values()) {
    if ((rec.status === 'RESERVATION_REQUESTED' || rec.status === 'HELD') && rec.expiresAt <= now) {
      const prev = rec.status;
      rec.status = 'EXPIRED';
      rec.activeLockKey = null;
      rec.version += 1;
      rec.updatedAt = now;
      expired += 1;
      await appendAudit({
        entityType: 'RESERVATION',
        entityCode: rec.reservationCode,
        fromStatus: prev,
        toStatus: 'EXPIRED',
        actorScope: 'SYSTEM_EXPIRY',
        reason: 'Hold TTL expired',
        nowMs: now,
      });
    }
  }
  return expired;
}

export async function createDurableTestRideBooking(params: {
  email: string;
  fullName: string;
  city: string;
  vehicleSlug: string;
  slotDate: string;
  slotTime: string;
  correlationId?: string;
  nowMs?: number;
}): Promise<
  | { ok: true; passCode: string; status: TestRideStatus }
  | { ok: false; conflict: boolean; error: string }
> {
  assertDurablePersistenceReady();
  const now = params.nowMs ?? Date.now();
  const emailHash = hashScope(params.email);
  const emailMasked = maskEmail(params.email);
  const activeLockKey = `${emailHash.slice(0, 24)}::${params.vehicleSlug}::${params.slotDate}::${params.slotTime}`;
  const passCode = `HRN-${randomInt(100, 1000)}-${params.vehicleSlug.slice(0, 3).toUpperCase()}`;
  const id = randomUUID();

  if (isPostgresConfigured()) {
    try {
      await withPgTransaction(async (client) => {
        await client.query(
          `INSERT INTO api_test_ride_bookings
            (id, pass_code, email_hash, email_masked, vehicle_slug, city, slot_date, slot_time, status, version, active_lock_key, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'SCHEDULED', 0, $9, $10, $10)`,
          [
            id,
            passCode,
            emailHash,
            emailMasked,
            params.vehicleSlug,
            params.city,
            params.slotDate,
            params.slotTime,
            activeLockKey,
            new Date(now).toISOString(),
          ]
        );

        await appendAudit(
          {
            entityType: 'TEST_RIDE',
            entityCode: passCode,
            fromStatus: null,
            toStatus: 'SCHEDULED',
            actorScope: emailMasked,
            reason: 'Test ride scheduled',
            correlationId: params.correlationId,
            nowMs: now,
          },
          client
        );

        await enqueueOutboxNotification(
          {
            eventType: 'TEST_RIDE_BOOKED',
            templateId: 'test-ride-confirmation',
            to: params.email,
            idempotencyKey: `test-ride:${passCode}`,
            data: {
              passCode,
              fullName: params.fullName,
              modelId: params.vehicleSlug,
              city: params.city,
              slotDate: params.slotDate,
              slotTime: params.slotTime,
            },
            nowMs: now,
          },
          client
        );
      });

      return { ok: true, passCode, status: 'SCHEDULED' };
    } catch (err) {
      if (isUniqueViolation(err)) {
        return {
          ok: false,
          conflict: true,
          error: 'A test-ride booking already exists for this slot.',
        };
      }
      throw err;
    }
  }

  for (const existing of memoryTestRides.values()) {
    if (existing.activeLockKey === activeLockKey) {
      return {
        ok: false,
        conflict: true,
        error: `A test-ride booking (${existing.passCode}) already exists for this slot.`,
      };
    }
  }

  enforceMapBound(
    memoryTestRides,
    MAX_IN_MEMORY_WORKFLOW_RECORDS,
    TEST_RIDE_TERMINAL_STATUSES,
    (record) => record.status
  );
  memoryTestRides.set(passCode, {
    id,
    passCode,
    emailHash,
    emailMasked,
    vehicleSlug: params.vehicleSlug,
    city: params.city,
    slotDate: params.slotDate,
    slotTime: params.slotTime,
    status: 'SCHEDULED',
    version: 0,
    activeLockKey,
    createdAt: now,
    updatedAt: now,
  });

  await appendAudit({
    entityType: 'TEST_RIDE',
    entityCode: passCode,
    fromStatus: null,
    toStatus: 'SCHEDULED',
    actorScope: emailMasked,
    reason: 'Test ride scheduled',
    correlationId: params.correlationId,
    nowMs: now,
  });

  await enqueueOutboxNotification({
    eventType: 'TEST_RIDE_BOOKED',
    templateId: 'test-ride-confirmation',
    to: params.email,
    idempotencyKey: `test-ride:${passCode}`,
    data: {
      passCode,
      fullName: params.fullName,
      modelId: params.vehicleSlug,
      city: params.city,
      slotDate: params.slotDate,
      slotTime: params.slotTime,
    },
    nowMs: now,
  });

  return { ok: true, passCode, status: 'SCHEDULED' };
}

export async function transitionTestRideStatus(params: {
  passCode: string;
  toStatus: TestRideStatus;
  actorScope: string;
  reason?: string;
  nowMs?: number;
}): Promise<{ ok: boolean; status?: TestRideStatus; error?: string }> {
  assertDurablePersistenceReady();
  const now = params.nowMs ?? Date.now();
  const clearsLock =
    params.toStatus === 'CANCELLED' ||
    params.toStatus === 'COMPLETED' ||
    params.toStatus === 'NO_SHOW';

  if (isPostgresConfigured()) {
    return withPgTransaction(async (client) => {
      const sel = await client.query<{ status: TestRideStatus; version: number }>(
        `SELECT status, version FROM api_test_ride_bookings WHERE pass_code = $1 FOR UPDATE`,
        [params.passCode]
      );
      const row = sel.rows[0];
      if (!row) return { ok: false, error: 'Test ride booking not found' };
      if (!TEST_RIDE_TRANSITIONS[row.status].includes(params.toStatus)) {
        return {
          ok: false,
          error: `Illegal test-ride transition from ${row.status} to ${params.toStatus}`,
        };
      }
      await client.query(
        `UPDATE api_test_ride_bookings
         SET status = $1,
             version = version + 1,
             active_lock_key = CASE WHEN $2 THEN NULL ELSE active_lock_key END,
             updated_at = $3
         WHERE pass_code = $4 AND version = $5`,
        [params.toStatus, clearsLock, new Date(now).toISOString(), params.passCode, row.version]
      );
      await appendAudit(
        {
          entityType: 'TEST_RIDE',
          entityCode: params.passCode,
          fromStatus: row.status,
          toStatus: params.toStatus,
          actorScope: params.actorScope,
          reason: params.reason,
          nowMs: now,
        },
        client
      );
      return { ok: true, status: params.toStatus };
    });
  }

  const rec = memoryTestRides.get(params.passCode);
  if (!rec) return { ok: false, error: 'Test ride booking not found' };
  if (!TEST_RIDE_TRANSITIONS[rec.status].includes(params.toStatus)) {
    return {
      ok: false,
      error: `Illegal test-ride transition from ${rec.status} to ${params.toStatus}`,
    };
  }
  const prev = rec.status;
  rec.status = params.toStatus;
  rec.version += 1;
  if (clearsLock) rec.activeLockKey = null;
  rec.updatedAt = now;
  await appendAudit({
    entityType: 'TEST_RIDE',
    entityCode: params.passCode,
    fromStatus: prev,
    toStatus: params.toStatus,
    actorScope: params.actorScope,
    reason: params.reason,
    nowMs: now,
  });
  return { ok: true, status: params.toStatus };
}

export async function createDurableServiceTicket(params: {
  email?: string;
  districtId: string;
  districtName: string;
  pinCode: string;
  routingQueue: string;
  physicalCoverageStatus: string;
  etaAvailable: boolean;
  priority?: string;
  correlationId?: string;
  nowMs?: number;
}): Promise<{ ok: true; ticketCode: string; workflowStatus: ServiceWorkflowStatus }> {
  assertDurablePersistenceReady();
  const now = params.nowMs ?? Date.now();
  const ticketCode = `SVC-${randomInt(10000, 100000)}`;
  const id = randomUUID();
  const emailHash = params.email ? hashScope(params.email) : null;
  const actorScope = params.email ? maskEmail(params.email) : 'ANONYMOUS_CUSTOMER';
  const priority = params.priority || 'NORMAL';

  if (isPostgresConfigured()) {
    await withPgTransaction(async (client) => {
      await client.query(
        `INSERT INTO api_service_tickets
          (id, ticket_code, email_hash, district_id, district_name, pin_code, routing_queue, physical_coverage_status, eta_available, workflow_status, priority, version, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'NEW', $10, 0, $11, $11)`,
        [
          id,
          ticketCode,
          emailHash,
          params.districtId,
          params.districtName,
          params.pinCode,
          params.routingQueue,
          params.physicalCoverageStatus,
          params.etaAvailable,
          priority,
          new Date(now).toISOString(),
        ]
      );

      await appendAudit(
        {
          entityType: 'SERVICE_TICKET',
          entityCode: ticketCode,
          fromStatus: null,
          toStatus: 'NEW',
          actorScope,
          reason: `Routed to ${params.routingQueue}`,
          correlationId: params.correlationId,
          nowMs: now,
        },
        client
      );

      if (params.email && params.email.includes('@')) {
        await enqueueOutboxNotification(
          {
            eventType: 'SERVICE_BOOKING_CREATED',
            templateId: 'service-booking-confirmation',
            to: params.email,
            idempotencyKey: `service:${ticketCode}`,
            data: { referenceId: ticketCode },
            nowMs: now,
          },
          client
        );
      }
    });

    return { ok: true, ticketCode, workflowStatus: 'NEW' };
  }

  enforceMapBound(
    memoryServiceTickets,
    MAX_IN_MEMORY_WORKFLOW_RECORDS,
    SERVICE_TICKET_TERMINAL_STATUSES,
    (record) => record.workflowStatus
  );
  memoryServiceTickets.set(ticketCode, {
    id,
    ticketCode,
    emailHash,
    districtId: params.districtId,
    districtName: params.districtName,
    pinCode: params.pinCode,
    routingQueue: params.routingQueue,
    physicalCoverageStatus: params.physicalCoverageStatus,
    etaAvailable: params.etaAvailable,
    workflowStatus: 'NEW',
    priority,
    assignedTo: null,
    version: 0,
    createdAt: now,
    updatedAt: now,
  });

  await appendAudit({
    entityType: 'SERVICE_TICKET',
    entityCode: ticketCode,
    fromStatus: null,
    toStatus: 'NEW',
    actorScope,
    reason: `Routed to ${params.routingQueue}`,
    correlationId: params.correlationId,
    nowMs: now,
  });

  if (params.email && params.email.includes('@')) {
    await enqueueOutboxNotification({
      eventType: 'SERVICE_BOOKING_CREATED',
      templateId: 'service-booking-confirmation',
      to: params.email,
      idempotencyKey: `service:${ticketCode}`,
      data: { referenceId: ticketCode },
      nowMs: now,
    });
  }

  return { ok: true, ticketCode, workflowStatus: 'NEW' };
}

export async function transitionServiceTicket(params: {
  ticketCode: string;
  toStatus: ServiceWorkflowStatus;
  actorScope: string;
  assignedTo?: string;
  expectedVersion?: number;
  reason?: string;
  nowMs?: number;
}): Promise<{ ok: boolean; workflowStatus?: ServiceWorkflowStatus; version?: number; error?: string }> {
  assertDurablePersistenceReady();
  const now = params.nowMs ?? Date.now();

  if (isPostgresConfigured()) {
    return withPgTransaction(async (client) => {
      const sel = await client.query<{
        workflow_status: ServiceWorkflowStatus;
        version: number;
      }>(
        `SELECT workflow_status, version FROM api_service_tickets WHERE ticket_code = $1 FOR UPDATE`,
        [params.ticketCode]
      );
      const row = sel.rows[0];
      if (!row) return { ok: false, error: 'Service ticket not found' };
      if (params.expectedVersion !== undefined && row.version !== params.expectedVersion) {
        return { ok: false, error: 'Optimistic lock version mismatch' };
      }
      if (!canTransitionServiceStatus(row.workflow_status, params.toStatus)) {
        return {
          ok: false,
          error: `Illegal service transition from ${row.workflow_status} to ${params.toStatus}`,
        };
      }
      const nextVersion = row.version + 1;
      await client.query(
        `UPDATE api_service_tickets
         SET workflow_status = $1,
             assigned_to = COALESCE($2, assigned_to),
             version = $3,
             updated_at = $4
         WHERE ticket_code = $5`,
        [
          params.toStatus,
          params.assignedTo ?? null,
          nextVersion,
          new Date(now).toISOString(),
          params.ticketCode,
        ]
      );
      await appendAudit(
        {
          entityType: 'SERVICE_TICKET',
          entityCode: params.ticketCode,
          fromStatus: row.workflow_status,
          toStatus: params.toStatus,
          actorScope: params.actorScope,
          reason: params.reason,
          nowMs: now,
        },
        client
      );
      return { ok: true, workflowStatus: params.toStatus, version: nextVersion };
    });
  }

  const rec = memoryServiceTickets.get(params.ticketCode);
  if (!rec) return { ok: false, error: 'Service ticket not found' };
  if (params.expectedVersion !== undefined && rec.version !== params.expectedVersion) {
    return { ok: false, error: 'Optimistic lock version mismatch' };
  }
  if (!canTransitionServiceStatus(rec.workflowStatus, params.toStatus)) {
    return {
      ok: false,
      error: `Illegal service transition from ${rec.workflowStatus} to ${params.toStatus}`,
    };
  }
  const prev = rec.workflowStatus;
  rec.workflowStatus = params.toStatus;
  if (params.assignedTo) rec.assignedTo = params.assignedTo;
  rec.version += 1;
  rec.updatedAt = now;
  await appendAudit({
    entityType: 'SERVICE_TICKET',
    entityCode: params.ticketCode,
    fromStatus: prev,
    toStatus: params.toStatus,
    actorScope: params.actorScope,
    reason: params.reason,
    nowMs: now,
  });
  return { ok: true, workflowStatus: params.toStatus, version: rec.version };
}

export function clearDurableWorkflowsForTest() {
  memoryReservations.clear();
  memoryTestRides.clear();
  memoryServiceTickets.clear();
  memoryAuditHistory.length = 0;
}
