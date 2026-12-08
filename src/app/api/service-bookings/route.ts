import { NextRequest, NextResponse } from 'next/server';
import { serviceBookingSchema } from '@/lib/validation';
import { routeOdishaServiceRequest } from '@/lib/operations/service-routing';
import { sendAdminNotification, sendTransactionalEmail } from '@/lib/email/email-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = serviceBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const { districtId, pinCode } = body as { districtId?: string; pinCode?: string };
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

    const ticketId = `SVC-${Math.floor(10000 + Math.random() * 89999)}`;
    const recipient = (body as { email?: string }).email;
    let deliveryConfigured = false;
    let deliveryStatus = 'FAILED';

    if (recipient && typeof recipient === 'string' && recipient.includes('@')) {
      const delivery = await sendTransactionalEmail({
        templateId: 'service-booking-confirmation',
        to: recipient,
        idempotencyKey: `service:${ticketId}`,
        data: { referenceId: ticketId },
      });
      deliveryConfigured = delivery.configured;
      deliveryStatus = delivery.status;
    }

    await sendAdminNotification({
      eventName: 'SERVICE_BOOKING_CREATED',
      referenceId: ticketId,
      idempotencyKey: `admin-svc:${ticketId}`,
    });

    return NextResponse.json({
      ok: true,
      prototypeMode: !deliveryConfigured,
      ticketId,
      booking: {
        ...parsed.data,
        ticketId,
        workflowStatus: 'NEW',
        routing: routing && routing.ok ? routing : null,
        status: 'PROTOTYPE_SCHEDULED',
        createdAt: new Date().toISOString(),
      },
      emailDelivery: { configured: deliveryConfigured, status: deliveryStatus },
      notice:
        routing && routing.ok
          ? routing.notice
          : 'Service slot recorded. Live Automotive Cloud workshop sync pending.',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
