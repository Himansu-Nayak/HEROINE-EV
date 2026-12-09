import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { serviceBookingSchema } from '@/lib/validation';
import { routeOdishaServiceRequest } from '@/lib/operations/service-routing';
import {
  acquireIdempotencyLock,
  completeIdempotencyRecord,
  failIdempotencyRecord,
} from '@/lib/operations/idempotency';
import { createDurableServiceTicket } from '@/lib/operations/durable-workflows';
import { processNotificationOutboxBatch } from '@/lib/email/outbox-service';
import { isPostgresConfigured } from '@/lib/email/pg-pool';
import { sendAdminNotification } from '@/lib/email/email-service';

export async function POST(request: NextRequest) {
  let idemRecordId: string | null = null;
  try {
    const body = await request.json();
    const parsed = serviceBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const { districtId, pinCode, email } = body as {
      districtId?: string;
      pinCode?: string;
      email?: string;
    };

    const routing =
      districtId || pinCode
        ? routeOdishaServiceRequest({
            districtId: districtId || '',
            pinCode: pinCode || '',
          })
        : null;
    if (routing && !routing.ok) {
      return NextResponse.json({ ok: false, error: routing.error }, { status: 400 });
    }

    const idemKey =
      request.headers.get('x-idempotency-key')?.trim() ||
      (body as { idempotencyKey?: string }).idempotencyKey?.trim();

    if (idemKey) {
      const lock = await acquireIdempotencyLock({
        callerScope: email || parsed.data.phone || 'anonymous',
        operationType: 'SERVICE_BOOKING',
        idempotencyKey: idemKey,
        requestPayload: { ...parsed.data, districtId, pinCode, email },
      });
      if (lock.outcome === 'REPLAY') {
        return NextResponse.json(lock.responseBody, { status: lock.responseStatus });
      }
      if (lock.outcome === 'CONFLICT_MISMATCH' || lock.outcome === 'IN_PROGRESS') {
        return NextResponse.json({ ok: false, error: lock.error }, { status: 409 });
      }
      idemRecordId = lock.recordId;
    }

    const correlationId = request.headers.get('x-request-id') || randomUUID();
    const created = await createDurableServiceTicket({
      email,
      districtId: routing && routing.ok ? routing.districtId : 'khordha',
      districtName: routing && routing.ok ? routing.districtName : 'Khordha',
      pinCode: routing && routing.ok ? routing.pinCode : '751001',
      routingQueue: routing && routing.ok ? routing.routingQueue : 'CENTRAL_ODISHA_OPERATIONS_QUEUE',
      physicalCoverageStatus:
        routing && routing.ok ? routing.physicalCoverageStatus : 'CENTRAL_QUEUE_UNVERIFIED_PHYSICAL',
      etaAvailable: routing && routing.ok ? routing.etaAvailable : false,
      correlationId,
    });

    const outboxBatch = await processNotificationOutboxBatch({ limit: 5 });

    await sendAdminNotification({
      eventName: 'SERVICE_BOOKING_CREATED',
      referenceId: created.ticketCode,
      idempotencyKey: `admin-svc:${created.ticketCode}`,
    });

    const payload = {
      ok: true,
      prototypeMode: !isPostgresConfigured(),
      ticketId: created.ticketCode,
      booking: {
        ...parsed.data,
        ticketId: created.ticketCode,
        workflowStatus: created.workflowStatus,
        routing: routing && routing.ok ? routing : null,
        status: 'DURABLE_NEW',
        createdAt: new Date().toISOString(),
      },
      emailDelivery: {
        configured: isPostgresConfigured(),
        status: outboxBatch.delivered > 0 ? 'DELIVERED' : 'QUEUED_OUTBOX',
      },
      notice:
        routing && routing.ok
          ? routing.notice
          : 'Service request recorded durably in central operations queue.',
    };

    if (idemRecordId) {
      await completeIdempotencyRecord({
        recordId: idemRecordId,
        responseStatus: 200,
        responseBody: payload,
        referenceId: created.ticketCode,
      });
    }

    return NextResponse.json(payload);
  } catch {
    if (idemRecordId) {
      await failIdempotencyRecord({ recordId: idemRecordId }).catch(() => undefined);
    }
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
