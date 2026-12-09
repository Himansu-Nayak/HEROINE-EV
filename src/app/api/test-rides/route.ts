import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { testRideSchema } from '@/lib/validation';
import {
  consumeOtpVerificationToken,
  verifyOtpVerificationToken,
} from '@/lib/email/otp-service';
import {
  acquireIdempotencyLock,
  completeIdempotencyRecord,
  failIdempotencyRecord,
} from '@/lib/operations/idempotency';
import { createDurableTestRideBooking } from '@/lib/operations/durable-workflows';
import { processNotificationOutboxBatch } from '@/lib/email/outbox-service';
import { isPostgresConfigured } from '@/lib/email/pg-pool';
import { sendAdminNotification, sendDealerNotification } from '@/lib/email/email-service';

export async function POST(request: NextRequest) {
  let idemRecordId: string | null = null;
  try {
    const body = await request.json();
    const parsed = testRideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || 'Validation failed',
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const verificationToken = (body as { verificationToken?: string }).verificationToken;
    const requiresOtpGrant =
      process.env.NODE_ENV === 'production' &&
      process.env.NEXT_PUBLIC_PROTOTYPE_MODE === 'false';
    if (requiresOtpGrant && !verificationToken) {
      return NextResponse.json(
        { ok: false, error: 'OTP verification grant is required for test-ride booking.' },
        { status: 401 }
      );
    }
    if (verificationToken) {
      const fastCheck = verifyOtpVerificationToken({
        token: verificationToken,
        email: parsed.data.email,
        purpose: 'TEST_RIDE',
      });
      if (!fastCheck.valid) {
        return NextResponse.json(
          { ok: false, error: fastCheck.reason || 'Invalid verification token for test ride' },
          { status: 403 }
        );
      }
    }

    const idemKey =
      request.headers.get('x-idempotency-key')?.trim() ||
      (body as { idempotencyKey?: string }).idempotencyKey?.trim();

    if (idemKey) {
      const lock = await acquireIdempotencyLock({
        callerScope: parsed.data.email,
        operationType: 'TEST_RIDE',
        idempotencyKey: idemKey,
        requestPayload: parsed.data,
      });
      if (lock.outcome === 'REPLAY') {
        return NextResponse.json(lock.responseBody, { status: lock.responseStatus });
      }
      if (lock.outcome === 'CONFLICT_MISMATCH' || lock.outcome === 'IN_PROGRESS') {
        return NextResponse.json({ ok: false, error: lock.error }, { status: 409 });
      }
      idemRecordId = lock.recordId;
    }

    if (verificationToken) {
      const consumed = await consumeOtpVerificationToken({
        token: verificationToken,
        email: parsed.data.email,
        purpose: 'TEST_RIDE',
        operation: idemKey ? `TEST_RIDE:${idemKey}` : 'TEST_RIDE',
      });
      if (!consumed.valid) {
        if (idemRecordId) await failIdempotencyRecord({ recordId: idemRecordId });
        return NextResponse.json(
          { ok: false, error: consumed.reason || 'Verification grant already consumed or expired' },
          { status: 403 }
        );
      }
    }

    const correlationId = request.headers.get('x-request-id') || randomUUID();
    const booking = await createDurableTestRideBooking({
      email: parsed.data.email,
      fullName: parsed.data.fullName,
      city: parsed.data.city,
      vehicleSlug: parsed.data.modelId,
      slotDate: parsed.data.date,
      slotTime: parsed.data.timeSlot,
      correlationId,
    });

    if (!booking.ok) {
      const errBody = { ok: false, error: booking.error };
      if (idemRecordId) {
        await completeIdempotencyRecord({
          recordId: idemRecordId,
          responseStatus: 409,
          responseBody: errBody,
        });
      }
      return NextResponse.json(errBody, { status: 409 });
    }

    const outboxBatch = await processNotificationOutboxBatch({ limit: 5 });

    await sendDealerNotification({
      dealerSlug: parsed.data.city.toLowerCase(),
      referenceId: booking.passCode,
      city: parsed.data.city,
      idempotencyKey: `dealer-test-ride:${booking.passCode}`,
    });

    await sendAdminNotification({
      eventName: 'TEST_RIDE_BOOKED',
      referenceId: booking.passCode,
      idempotencyKey: `admin-test-ride:${booking.passCode}`,
    });

    const payload = {
      ok: true,
      prototypeMode: !isPostgresConfigured(),
      passCode: booking.passCode,
      booking: {
        ...parsed.data,
        passCode: booking.passCode,
        status: booking.status,
        createdAt: new Date().toISOString(),
      },
      emailDelivery: {
        configured: isPostgresConfigured(),
        status: outboxBatch.delivered > 0 ? 'DELIVERED' : 'QUEUED_OUTBOX',
      },
      notice:
        'Test-ride request recorded durably. Confirmation will be dispatched via the notification outbox.',
    };

    if (idemRecordId) {
      await completeIdempotencyRecord({
        recordId: idemRecordId,
        responseStatus: 200,
        responseBody: payload,
        referenceId: booking.passCode,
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
