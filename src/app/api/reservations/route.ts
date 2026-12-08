import { NextRequest, NextResponse } from 'next/server';
import { reservationSchema } from '@/lib/validation';
import { sendAdminNotification, sendTransactionalEmail } from '@/lib/email/email-service';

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

    const reservationId = `RES-${Math.floor(100000 + Math.random() * 899999)}`;

    const customerDelivery = await sendTransactionalEmail({
      templateId: 'reservation-confirmation',
      to: parsed.data.email,
      idempotencyKey: `reservation:${reservationId}`,
      data: {
        reservationCode: reservationId,
        fullName: parsed.data.fullName,
        modelId: parsed.data.modelId,
        colorway: parsed.data.colorwayId,
        city: parsed.data.city,
      },
    });

    await sendAdminNotification({
      eventName: 'RESERVATION_HELD',
      referenceId: reservationId,
      idempotencyKey: `admin-res:${reservationId}`,
    });

    return NextResponse.json({
      ok: true,
      prototypeMode: !customerDelivery.configured,
      reservationId,
      reservation: {
        ...parsed.data,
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
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
