import { NextRequest, NextResponse } from 'next/server';
import { warrantyClaimSchema } from '@/lib/validation';
import { sendAdminNotification, sendTransactionalEmail } from '@/lib/email/email-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = warrantyClaimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const claimId = `WRN-${Math.floor(1000 + Math.random() * 8999)}`;
    const recipient = (body as { email?: string }).email;
    let deliveryConfigured = false;
    let deliveryStatus = 'FAILED';

    if (recipient && typeof recipient === 'string' && recipient.includes('@')) {
      const delivery = await sendTransactionalEmail({
        templateId: 'warranty-claim-acknowledgement',
        to: recipient,
        idempotencyKey: `warranty:${claimId}`,
        data: { referenceId: claimId },
      });
      deliveryConfigured = delivery.configured;
      deliveryStatus = delivery.status;
    }

    await sendAdminNotification({
      eventName: 'WARRANTY_CLAIM_SUBMITTED',
      referenceId: claimId,
      idempotencyKey: `admin-wrn:${claimId}`,
    });

    return NextResponse.json({
      ok: true,
      prototypeMode: !deliveryConfigured,
      claimId,
      claim: { ...parsed.data, claimId, stage: 'Submitted (Prototype)', createdAt: new Date().toISOString() },
      emailDelivery: { configured: deliveryConfigured, status: deliveryStatus },
      notice: 'Warranty claim logged. Final warranty terms to be confirmed.',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
