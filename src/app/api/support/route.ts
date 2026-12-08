import { NextRequest, NextResponse } from 'next/server';
import { supportTicketSchema } from '@/lib/validation';
import { sendAdminNotification, sendTransactionalEmail } from '@/lib/email/email-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = supportTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const referenceId = `SUP-${Math.floor(10000 + Math.random() * 89999)}`;
    const delivery = await sendTransactionalEmail({
      templateId: 'support-ticket-acknowledgement',
      to: parsed.data.email,
      idempotencyKey: `support:${referenceId}`,
      data: { referenceId, fullName: parsed.data.fullName },
    });

    await sendAdminNotification({
      eventName: 'SUPPORT_TICKET_CREATED',
      referenceId,
      idempotencyKey: `admin-sup:${referenceId}`,
    });

    return NextResponse.json({
      ok: true,
      prototypeMode: !delivery.configured,
      referenceId,
      emailDelivery: { configured: delivery.configured, status: delivery.status },
      notice: delivery.configured
        ? 'Support inquiry logged and acknowledgement dispatched.'
        : 'Support inquiry logged in prototype mode (Resend credentials not configured).',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
