import { createHmac, timingSafeEqual } from 'node:crypto';

export type PaymentGatewayProvider = 'razorpay' | 'cashfree' | 'phonepe' | 'unconfigured';

export interface GatewayAvailability {
  configured: boolean;
  provider: PaymentGatewayProvider;
  reason?: string;
}

export interface GatewayOrderInitRequest {
  orderRef: string;
  amountInr: number;
  currency: 'INR';
  idempotencyKey: string;
  customerEmail: string;
}

export interface GatewayOrderInitResult {
  ok: boolean;
  provider: PaymentGatewayProvider;
  providerOrderId?: string;
  errorCode?: 'GATEWAY_NOT_CONFIGURED' | 'GATEWAY_ERROR';
  message: string;
}

export function getPaymentGatewayStatus(): GatewayAvailability {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    return { configured: true, provider: 'razorpay' };
  }
  if (process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY) {
    return { configured: true, provider: 'cashfree' };
  }
  if (process.env.PHONEPE_MERCHANT_ID && process.env.PHONEPE_SALT_KEY) {
    return { configured: true, provider: 'phonepe' };
  }
  return {
    configured: false,
    provider: 'unconfigured',
    reason:
      'No authorized Indian payment gateway credentials (Razorpay, Cashfree, or PhonePe) are configured.',
  };
}

export function safeHexOrBase64Equal(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Razorpay Checkout Verification: HMAC-SHA256(order_id + "|" + payment_id, key_secret) -> hex
 */
export function verifyRazorpayCheckoutSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  keySecret: string;
}): boolean {
  if (!params.orderId || !params.paymentId || !params.signature || !params.keySecret) {
    return false;
  }
  const expected = createHmac('sha256', params.keySecret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex');
  return safeHexOrBase64Equal(expected, params.signature);
}

/**
 * Razorpay Webhook Verification: HMAC-SHA256(rawBody, webhookSecret) -> hex
 */
export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret: string;
}): boolean {
  if (!params.rawBody || !params.signature || !params.webhookSecret) return false;
  const expected = createHmac('sha256', params.webhookSecret)
    .update(params.rawBody)
    .digest('hex');
  return safeHexOrBase64Equal(expected, params.signature);
}

/**
 * Cashfree Webhook Verification: Base64(HMAC-SHA256(timestamp + rawBody, clientSecret))
 * with 5-minute replay window.
 */
export function verifyCashfreeWebhookSignature(params: {
  rawBody: string;
  timestampMs: string;
  signature: string;
  clientSecret: string;
  nowMs?: number;
}): { valid: boolean; reason?: string } {
  if (!params.rawBody || !params.timestampMs || !params.signature || !params.clientSecret) {
    return { valid: false, reason: 'Missing required signature parameters' };
  }
  const ts = Number(params.timestampMs);
  if (!Number.isFinite(ts)) {
    return { valid: false, reason: 'Invalid webhook timestamp' };
  }
  const now = params.nowMs ?? Date.now();
  if (Math.abs(now - ts) > 300_000) {
    return { valid: false, reason: 'Webhook timestamp outside 300s replay window' };
  }
  const expected = createHmac('sha256', params.clientSecret)
    .update(`${params.timestampMs}${params.rawBody}`)
    .digest('base64');
  if (!safeHexOrBase64Equal(expected, params.signature)) {
    return { valid: false, reason: 'Signature mismatch' };
  }
  return { valid: true };
}

export async function initiateGatewayPayment(
  req: GatewayOrderInitRequest
): Promise<GatewayOrderInitResult> {
  const availability = getPaymentGatewayStatus();
  if (!availability.configured) {
    return {
      ok: false,
      provider: 'unconfigured',
      errorCode: 'GATEWAY_NOT_CONFIGURED',
      message: `Payment initialization blocked for ${req.orderRef}: ${availability.reason}`,
    };
  }
  return {
    ok: false,
    provider: availability.provider,
    errorCode: 'GATEWAY_NOT_CONFIGURED',
    message: `Provider ${availability.provider} adapter requires live sandbox API activation.`,
  };
}
