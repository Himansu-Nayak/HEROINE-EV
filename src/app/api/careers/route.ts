import { NextRequest, NextResponse } from 'next/server';
import { careerApplicationSchema } from '@/lib/validation';
import { sendAdminNotification, sendTransactionalEmail } from '@/lib/email/email-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = careerApplicationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const applicationId = `ATS-${Math.floor(10000 + Math.random() * 89999)}`;
    const delivery = await sendTransactionalEmail({
      templateId: 'career-application-acknowledgement',
      to: parsed.data.email,
      idempotencyKey: `career:${applicationId}`,
      data: {
        referenceId: applicationId,
        fullName: parsed.data.fullName,
        role: parsed.data.roleId,
      },
    });

    await sendAdminNotification({
      eventName: 'CAREER_APPLICATION_RECEIVED',
      referenceId: applicationId,
      idempotencyKey: `admin-ats:${applicationId}`,
    });

    return NextResponse.json({
      ok: true,
      prototypeMode: !delivery.configured,
      applicationId,
      emailDelivery: { configured: delivery.configured, status: delivery.status },
      notice: delivery.configured
        ? 'Application captured and acknowledgement dispatched.'
        : 'Prototype application captured (Resend credentials not configured).',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
