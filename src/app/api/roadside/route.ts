import { NextRequest, NextResponse } from 'next/server';
import { roadsideSchema } from '@/lib/validation';
import { sendAdminNotification, sendTransactionalEmail } from '@/lib/email/email-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = roadsideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const dispatchId = `SOS-${Math.floor(1000 + Math.random() * 8999)}`;
    const recipient = (body as { email?: string }).email;
    let deliveryConfigured = false;
    let deliveryStatus = 'FAILED';

    if (recipient && typeof recipient === 'string' && recipient.includes('@')) {
      const delivery = await sendTransactionalEmail({
        templateId: 'roadside-assistance-acknowledgement',
        to: recipient,
        idempotencyKey: `roadside:${dispatchId}`,
        data: { referenceId: dispatchId },
      });
      deliveryConfigured = delivery.configured;
      deliveryStatus = delivery.status;
    }

    await sendAdminNotification({
      eventName: 'ROADSIDE_SOS_DISPATCH',
      referenceId: dispatchId,
      idempotencyKey: `admin-sos:${dispatchId}`,
    });

    return NextResponse.json({
      ok: true,
      prototypeMode: !deliveryConfigured,
      dispatchId,
      dispatch: {
        ...parsed.data,
        dispatchId,
        status: 'PROTOTYPE_TRIAGED',
        createdAt: new Date().toISOString(),
      },
      emailDelivery: { configured: deliveryConfigured, status: deliveryStatus },
      notice:
        'Prototype SOS triage created. In a real roadside emergency, contact local emergency services or your authorized roadside desk.',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
