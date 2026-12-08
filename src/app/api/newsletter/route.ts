import { NextRequest, NextResponse } from 'next/server';
import { newsletterSchema } from '@/lib/validation';
import { sendTransactionalEmail } from '@/lib/email/email-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || 'Invalid email address',
        },
        { status: 400 }
      );
    }

    const delivery = await sendTransactionalEmail({
      templateId: 'newsletter-confirmation',
      to: parsed.data.email,
      idempotencyKey: `newsletter:${parsed.data.email.toLowerCase()}`,
      data: {},
    });

    return NextResponse.json({
      ok: true,
      prototypeMode: !delivery.configured,
      emailDelivery: {
        configured: delivery.configured,
        status: delivery.status,
        messageId: delivery.messageId,
      },
      message: delivery.configured
        ? 'Telemetry dispatch subscription confirmed via email.'
        : 'Telemetry dispatch subscription queued (Resend credentials not configured).',
      email: parsed.data.email,
      subscribedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request payload' }, { status: 400 });
  }
}
