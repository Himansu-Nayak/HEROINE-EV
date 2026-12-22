import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  verifyCashfreeWebhookSignature,
  verifyRazorpayWebhookSignature,
} from '@/lib/commerce/gateway-adapter';
import {
  normalizePaymentWebhookEvent,
  settleVerifiedPaymentEvent,
  validateNormalizedPaymentEvent,
  type PaymentSettlementResult,
  type PaymentWebhookProvider,
} from '@/lib/commerce/payment-settlement';

async function settleAndRespond(params: {
  provider: PaymentWebhookProvider;
  rawBody: string;
  eventIdFallback: string;
  eventIdHeader: string | null;
}) {
  const fallbackEventId = params.eventIdHeader || params.eventIdFallback;
  let event = normalizePaymentWebhookEvent(
    params.provider,
    params.rawBody,
    fallbackEventId
  );
  if (!event) {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON webhook payload' },
      { status: 400 }
    );
  }
  if (!event.eventId) {
    event = {
      ...event,
      eventId: createHash('sha256').update(params.rawBody).digest('hex').slice(0, 32),
    };
  }

  const validationErrors = validateNormalizedPaymentEvent(event);
  if (validationErrors.length > 0) {
    return NextResponse.json(
      { ok: false, error: 'Invalid payment webhook event payload', details: validationErrors },
      { status: 422 }
    );
  }

  let result: PaymentSettlementResult;
  try {
    result = await settleVerifiedPaymentEvent(event, { rawBody: params.rawBody });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Payment settlement persistence is unavailable' },
      { status: 503 }
    );
  }

  if (result.outcome === 'REJECTED') {
    return NextResponse.json(
      {
        ok: false,
        provider: params.provider,
        verified: true,
        outcome: result.outcome,
        error: result.reason || 'Payment event could not be matched to an order.',
      },
      { status: 422 }
    );
  }

  if (result.outcome === 'DISCREPANCY') {
    return NextResponse.json(
      {
        ok: false,
        provider: params.provider,
        verified: true,
        duplicate: false,
        outcome: result.outcome,
        discrepancyType: result.discrepancyType,
        requiresManualReview: true,
        error: result.summary || 'Payment event requires manual reconciliation.',
      },
      { status: 409 }
    );
  }

  return NextResponse.json({
    ok: true,
    provider: params.provider,
    verified: true,
    duplicate: result.outcome === 'DUPLICATE' || result.outcome === 'ALREADY_SETTLED',
    outcome: result.outcome,
    orderRef: result.orderRef,
    paymentRef: result.paymentRef,
  });
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  if (!rawBody) {
    return NextResponse.json({ ok: false, error: 'Empty webhook payload' }, { status: 400 });
  }

  const razorpaySig = request.headers.get('x-razorpay-signature');
  const cashfreeSig = request.headers.get('x-webhook-signature');
  const cashfreeTs = request.headers.get('x-webhook-timestamp');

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
    return settleAndRespond({
      provider: 'razorpay',
      rawBody,
      eventIdFallback: '',
      eventIdHeader: request.headers.get('x-razorpay-event-id'),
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
    return settleAndRespond({
      provider: 'cashfree',
      rawBody,
      eventIdFallback: '',
      eventIdHeader: null,
    });
  }

  return NextResponse.json(
    { ok: false, error: 'Missing gateway webhook signature headers' },
    { status: 401 }
  );
}
