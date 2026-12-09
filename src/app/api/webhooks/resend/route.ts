import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { applyWebhookEvent } from '@/lib/email/email-store';
import type { EmailDeliveryStatus } from '@/lib/email/email-types';

const TOLERANCE_SEC = 300;

export function verifySvixSignature(params: {
  rawBody: string;
  svixId: string | null;
  svixTimestamp: string | null;
  svixSignature: string | null;
  webhookSecret: string;
  nowSec?: number;
}): boolean {
  const { rawBody, svixId, svixTimestamp, svixSignature, webhookSecret } = params;
  if (!svixId || !svixTimestamp || !svixSignature || !webhookSecret) return false;

  const tsNum = Number(svixTimestamp);
  const nowSec = params.nowSec ?? Math.floor(Date.now() / 1000);
  if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > TOLERANCE_SEC) return false;

  const secretBase64 = webhookSecret.startsWith('whsec_')
    ? webhookSecret.slice('whsec_'.length)
    : webhookSecret;
  const secretBytes = Buffer.from(secretBase64, 'base64');
  const signedPayload = `${svixId}.${svixTimestamp}.${rawBody}`;
  const expectedSig = createHmac('sha256', secretBytes).update(signedPayload).digest('base64');

  const candidates = svixSignature.split(' ').map((part) => {
    const [, sig] = part.split(',');
    return sig || part;
  });

  for (const candidate of candidates) {
    try {
      const a = Buffer.from(candidate, 'utf8');
      const b = Buffer.from(expectedSig, 'utf8');
      if (a.length === b.length && timingSafeEqual(a, b)) {
        return true;
      }
    } catch {
      // continue
    }
  }
  return false;
}

function mapResendEventStatus(type: string): EmailDeliveryStatus | null {
  switch (type) {
    case 'email.sent':
      return 'SENT';
    case 'email.delivered':
      return 'DELIVERED';
    case 'email.bounced':
      return 'BOUNCED';
    case 'email.complained':
      return 'COMPLAINED';
    case 'email.delivery_delayed':
    case 'email.failed':
      return 'FAILED';
    default:
      return null;
  }
}

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET?.trim() || '';
  if (!webhookSecret) {
    return NextResponse.json(
      { ok: false, error: 'Webhook verification secret not configured' },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const svixId = request.headers.get('svix-id');
  const svixTimestamp = request.headers.get('svix-timestamp');
  const svixSignature = request.headers.get('svix-signature');

  const valid = verifySvixSignature({
    rawBody,
    svixId,
    svixTimestamp,
    svixSignature,
    webhookSecret,
  });

  if (!valid) {
    return NextResponse.json({ ok: false, error: 'Invalid webhook signature' }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody) as {
      type?: string;
      data?: { email_id?: string };
    };
    const mapped = mapResendEventStatus(payload.type || '');
    const providerMessageId = payload.data?.email_id || '';

    if (!mapped || !providerMessageId || !svixId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const outcome = await applyWebhookEvent({
      svixId,
      eventType: payload.type,
      providerMessageId,
      status: mapped,
    });

    return NextResponse.json({
      ok: true,
      duplicate: outcome.duplicate,
      matched: outcome.matched,
      status: mapped,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid webhook payload' }, { status: 400 });
  }
}
