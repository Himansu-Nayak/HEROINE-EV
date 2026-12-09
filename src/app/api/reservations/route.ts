import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { reservationSchema } from '@/lib/validation';
import { buildConfigurationSummary } from '@/lib/configurator/engine';
import {
  consumeOtpVerificationToken,
  verifyOtpVerificationToken,
} from '@/lib/email/otp-service';
import {
  acquireIdempotencyLock,
  completeIdempotencyRecord,
  failIdempotencyRecord,
} from '@/lib/operations/idempotency';
import { createDurableReservationHold } from '@/lib/operations/durable-workflows';
import { processNotificationOutboxBatch } from '@/lib/email/outbox-service';
import { isPostgresConfigured } from '@/lib/email/pg-pool';
import { sendAdminNotification } from '@/lib/email/email-service';

export async function POST(request: NextRequest) {
  let idemRecordId: string | null = null;
  try {
    const body = await request.json();
    const parsed = reservationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const verificationToken = (body as { verificationToken?: string }).verificationToken;
    const requiresOtpGrant =
      process.env.NODE_ENV === 'production' &&
      process.env.NEXT_PUBLIC_PROTOTYPE_MODE === 'false';
    if (requiresOtpGrant && !verificationToken) {
      return NextResponse.json(
        { ok: false, error: 'OTP verification grant is required for reservation submission.' },
        { status: 401 }
      );
    }
    if (verificationToken) {
      const fastCheck = verifyOtpVerificationToken({
        token: verificationToken,
        email: parsed.data.email,
        purpose: 'RESERVATION',
      });
      if (!fastCheck.valid) {
        return NextResponse.json(
          { ok: false, error: fastCheck.reason || 'Invalid verification token for reservation' },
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
        operationType: 'RESERVATION',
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
        purpose: 'RESERVATION',
        operation: idemKey ? `RESERVATION:${idemKey}` : 'RESERVATION',
      });
      if (!consumed.valid) {
        if (idemRecordId) await failIdempotencyRecord({ recordId: idemRecordId });
        return NextResponse.json(
          { ok: false, error: consumed.reason || 'Verification grant already consumed or expired' },
          { status: 403 }
        );
      }
    }

    // Revalidate configuration server-side (never trust client-submitted price/accessories)
    const serverConfig = buildConfigurationSummary({
      vehicleId: parsed.data.modelId,
      variantId: parsed.data.variantId,
      finishId: parsed.data.colorwayId,
      accessoryIds: parsed.data.accessoryIds ?? [],
    });

    const correlationId = request.headers.get('x-request-id') || randomUUID();
    const hold = await createDurableReservationHold({
      email: parsed.data.email,
      fullName: parsed.data.fullName,
      city: parsed.data.city,
      vehicleSlug: serverConfig.facts.vehicle.id,
      variantId: serverConfig.facts.variant.id,
      colorwaySlug: serverConfig.facts.finish.id,
      configRef: serverConfig.configRef,
      verifiedBasePriceInr: serverConfig.facts.verifiedBasePriceInr,
      quotationRequired: serverConfig.unverified.quotationRequired,
      correlationId,
    });

    if (!hold.ok) {
      const errBody = { ok: false, error: hold.error };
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
    await sendAdminNotification({
      eventName: 'RESERVATION_HELD',
      referenceId: hold.reservationCode,
      idempotencyKey: `admin-res:${hold.reservationCode}`,
    });

    const payload = {
      ok: true,
      prototypeMode: !isPostgresConfigured(),
      reservationId: hold.reservationCode,
      reservation: {
        ...parsed.data,
        modelId: serverConfig.facts.vehicle.id,
        colorwayId: serverConfig.facts.finish.id,
        accessoryIds: serverConfig.selections.accessoryIds,
        configRef: serverConfig.configRef,
        verifiedBasePriceInr: serverConfig.facts.verifiedBasePriceInr,
        quotationRequired: serverConfig.unverified.quotationRequired,
        reservationId: hold.reservationCode,
        status: hold.status,
        expiresAt: hold.expiresAt,
        createdAt: new Date().toISOString(),
      },
      emailDelivery: {
        configured: isPostgresConfigured(),
        status: outboxBatch.delivered > 0 ? 'DELIVERED' : 'QUEUED_OUTBOX',
      },
      notice:
        'Allocation hold recorded durably (non-payment HELD). Payment gateway integration is not active.',
    };

    if (idemRecordId) {
      await completeIdempotencyRecord({
        recordId: idemRecordId,
        responseStatus: 200,
        responseBody: payload,
        referenceId: hold.reservationCode,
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
