import { NextRequest, NextResponse } from 'next/server';
import { testRideSchema } from '@/lib/validation';
import { verifyOtpVerificationToken } from '@/lib/email/otp-service';
import {
  sendAdminNotification,
  sendDealerNotification,
  sendTransactionalEmail,
} from '@/lib/email/email-service';

const activeTestRides = new Map<string, string>();

export async function POST(request: NextRequest) {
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
    if (verificationToken) {
      const tokenCheck = verifyOtpVerificationToken({
        token: verificationToken,
        email: parsed.data.email,
        purpose: 'TEST_RIDE',
      });
      if (!tokenCheck.valid) {
        return NextResponse.json(
          { ok: false, error: tokenCheck.reason || 'Invalid verification token for test ride' },
          { status: 403 }
        );
      }
    }

    const rideKey = `${parsed.data.email.toLowerCase()}::${parsed.data.modelId}::${parsed.data.date}::${parsed.data.timeSlot}`;
    if (activeTestRides.has(rideKey)) {
      return NextResponse.json(
        {
          ok: false,
          error: `A test-ride booking (${activeTestRides.get(rideKey)}) already exists for this slot.`,
        },
        { status: 409 }
      );
    }

    const passCode = `HRN-${Math.floor(100 + Math.random() * 899)}-${parsed.data.modelId
      .slice(0, 3)
      .toUpperCase()}`;
    activeTestRides.set(rideKey, passCode);

    const customerDelivery = await sendTransactionalEmail({
      templateId: 'test-ride-confirmation',
      to: parsed.data.email,
      idempotencyKey: `test-ride:${passCode}`,
      data: {
        passCode,
        fullName: parsed.data.fullName,
        modelId: parsed.data.modelId,
        city: parsed.data.city,
        slotDate: parsed.data.date,
        slotTime: parsed.data.timeSlot,
      },
    });

    await sendDealerNotification({
      dealerSlug: parsed.data.city.toLowerCase(),
      referenceId: passCode,
      city: parsed.data.city,
      idempotencyKey: `dealer-test-ride:${passCode}`,
    });

    await sendAdminNotification({
      eventName: 'TEST_RIDE_BOOKED',
      referenceId: passCode,
      idempotencyKey: `admin-test-ride:${passCode}`,
    });

    return NextResponse.json({
      ok: true,
      prototypeMode: !customerDelivery.configured,
      passCode,
      booking: {
        ...parsed.data,
        passCode,
        status: customerDelivery.configured ? 'CONFIRMED' : 'PROTOTYPE_CONFIRMED',
        createdAt: new Date().toISOString(),
      },
      emailDelivery: {
        configured: customerDelivery.configured,
        status: customerDelivery.status,
        messageId: customerDelivery.messageId,
      },
      notice: customerDelivery.configured
        ? 'Test ride booking recorded and acknowledgement dispatched.'
        : 'Prototype booking recorded locally. Live dealer calendar DMS & Resend credentials pending.',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
