import { NextRequest, NextResponse } from 'next/server';
import {
  verifyCashfreeWebhookSignature,
  verifyRazorpayWebhookSignature,
} from '@/lib/commerce/gateway-adapter';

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
    return NextResponse.json({ ok: true, provider: 'razorpay', verified: true });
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
    return NextResponse.json({ ok: true, provider: 'cashfree', verified: true });
  }

  return NextResponse.json(
    { ok: false, error: 'Missing gateway webhook signature headers' },
    { status: 401 }
  );
}
