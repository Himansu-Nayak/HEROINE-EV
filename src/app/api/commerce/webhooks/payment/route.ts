import { createHash, randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  verifyCashfreeWebhookSignature,
  verifyRazorpayWebhookSignature,
} from '@/lib/commerce/gateway-adapter';
import { isPostgresConfigured, withPgTransaction } from '@/lib/email/pg-pool';

const memoryWebhookEvents = new Set<string>();

async function recordWebhookIdempotently(params: {
  provider: string;
  eventId: string;
  eventType: string;
  rawBody: string;
}): Promise<{ duplicate: boolean }> {
  const payloadHash = createHash('sha256').update(params.rawBody).digest('hex');
  if (isPostgresConfigured()) {
    return withPgTransaction(async (client) => {
      const now = new Date().toISOString();
      const res = await client.query<{ id: string }>(
        `INSERT INTO payment_webhook_events
          (id, provider, event_id, event_type, signature_verified, raw_payload_hash, processing_status, received_at, processed_at)
         VALUES ($1, $2, $3, $4, TRUE, $5, 'PROCESSED', $6, $6)
         ON CONFLICT (provider, event_id) DO NOTHING
         RETURNING id`,
        [randomUUID(), params.provider, params.eventId, params.eventType, payloadHash, now]
      );
      return { duplicate: res.rowCount === 0 };
    });
  }

  const key = `${params.provider}::${params.eventId}`;
  if (memoryWebhookEvents.has(key)) {
    return { duplicate: true };
  }
  memoryWebhookEvents.add(key);
  return { duplicate: false };
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  if (!rawBody) {
    return NextResponse.json({ ok: false, error: 'Empty webhook payload' }, { status: 400 });
  }

  const razorpaySig = request.headers.get('x-razorpay-signature');
  const cashfreeSig = request.headers.get('x-webhook-signature');
  const cashfreeTs = request.headers.get('x-webhook-timestamp');

  let eventType = 'unknown';
  let eventId = request.headers.get('x-razorpay-event-id') || '';
  try {
    const parsed = JSON.parse(rawBody) as { event?: string; id?: string; type?: string };
    eventType = parsed.event || parsed.type || 'unknown';
    if (!eventId) {
      eventId =
        parsed.id ||
        createHash('sha256').update(rawBody).digest('hex').slice(0, 32);
    }
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON webhook payload' }, { status: 400 });
  }

  if (razorpaySig) {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    if (!secret) {
      return NextResponse.json(
        { ok: false, error: 'RAZORPAY_WEBHOOK_SECRET is not configured' },
        { status: 503 }
      );
    }
    const valid = verifyRazorpayWebhookSignature({
      rawBody,
      signature: razorpaySig,
      webhookSecret: secret,
    });
    if (!valid) {
      return NextResponse.json({ ok: false, error: 'Invalid Razorpay signature' }, { status: 401 });
    }
    const rec = await recordWebhookIdempotently({
      provider: 'razorpay',
      eventId,
      eventType,
      rawBody,
    });
    return NextResponse.json({
      ok: true,
      provider: 'razorpay',
      verified: true,
      duplicate: rec.duplicate,
    });
  }

  if (cashfreeSig && cashfreeTs) {
    const secret = process.env.CASHFREE_SECRET_KEY || '';
    if (!secret) {
      return NextResponse.json(
        { ok: false, error: 'CASHFREE_SECRET_KEY is not configured' },
        { status: 503 }
      );
    }
    const check = verifyCashfreeWebhookSignature({
      rawBody,
      timestampMs: cashfreeTs,
      signature: cashfreeSig,
      clientSecret: secret,
    });
    if (!check.valid) {
      return NextResponse.json(
        { ok: false, error: check.reason || 'Invalid Cashfree signature' },
        { status: 401 }
      );
    }
    const rec = await recordWebhookIdempotently({
      provider: 'cashfree',
      eventId,
      eventType,
      rawBody,
    });
    return NextResponse.json({
      ok: true,
      provider: 'cashfree',
      verified: true,
      duplicate: rec.duplicate,
    });
  }

  return NextResponse.json(
    { ok: false, error: 'Missing gateway webhook signature headers' },
    { status: 401 }
  );
}
