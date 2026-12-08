import { NextRequest, NextResponse } from 'next/server';
import { reservationSchema } from '@/lib/validation';
import { buildConfigurationSummary } from '@/lib/configurator/engine';
import { verifyOtpVerificationToken } from '@/lib/email/otp-service';
import { sendAdminNotification, sendTransactionalEmail } from '@/lib/email/email-service';

const activeHolds = new Map<string, string>();
const idempotencyResponses = new Map<string, Record<string, unknown>>();

export async function POST(request: NextRequest) {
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
    if (verificationToken) {
      const tokenCheck = verifyOtpVerificationToken({
        token: verificationToken,
        email: parsed.data.email,
        purpose: 'RESERVATION',
      });
      if (!tokenCheck.valid) {
        return NextResponse.json(
          { ok: false, error: tokenCheck.reason || 'Invalid verification token for reservation' },
          { status: 403 }
        );
      }
    }

    const idemKey =
      request.headers.get('x-idempotency-key')?.trim() ||
      (body as { idempotencyKey?: string }).idempotencyKey?.trim();
    if (idemKey && idempotencyResponses.has(idemKey)) {
      return NextResponse.json(idempotencyResponses.get(idemKey));
    }

    // Revalidate configuration server-side (never trust client-submitted price/accessories)
    const serverConfig = buildConfigurationSummary({
      vehicleId: parsed.data.modelId,
      variantId: parsed.data.variantId,
      finishId: parsed.data.colorwayId,
      accessoryIds: parsed.data.accessoryIds ?? [],
    });

    const holdKey = `${parsed.data.email.toLowerCase()}::${serverConfig.facts.vehicle.id}::${serverConfig.facts.finish.id}`;
    if (activeHolds.has(holdKey)) {
      return NextResponse.json(
        {
          ok: false,
          error: `An active allocation hold (${activeHolds.get(holdKey)}) already exists for this email and configuration.`,
        },
        { status: 409 }
      );
    }

    const reservationId = `RES-${Math.floor(100000 + Math.random() * 899999)}`;

    const customerDelivery = await sendTransactionalEmail({
      templateId: 'reservation-confirmation',
      to: parsed.data.email,
      idempotencyKey: `reservation:${reservationId}`,
      data: {
        reservationCode: reservationId,
        fullName: parsed.data.fullName,
        modelId: serverConfig.facts.vehicle.id,
        colorway: serverConfig.facts.finish.id,
        city: parsed.data.city,
      },
    });

    await sendAdminNotification({
      eventName: 'RESERVATION_HELD',
      referenceId: reservationId,
      idempotencyKey: `admin-res:${reservationId}`,
    });

    const payload = {
      ok: true,
      prototypeMode: !customerDelivery.configured,
      reservationId,
      reservation: {
        ...parsed.data,
        modelId: serverConfig.facts.vehicle.id,
        colorwayId: serverConfig.facts.finish.id,
        accessoryIds: serverConfig.selections.accessoryIds,
        configRef: serverConfig.configRef,
        verifiedBasePriceInr: serverConfig.facts.verifiedBasePriceInr,
        quotationRequired: serverConfig.unverified.quotationRequired,
        reservationId,
        status: 'PROTOTYPE_HELD',
        createdAt: new Date().toISOString(),
      },
      emailDelivery: {
        configured: customerDelivery.configured,
        status: customerDelivery.status,
        messageId: customerDelivery.messageId,
      },
      notice:
        'Allocation hold recorded (non-payment HELD). Payment gateway integration is not active.',
    };
    activeHolds.set(holdKey, reservationId);
    if (idemKey) idempotencyResponses.set(idemKey, payload);
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
