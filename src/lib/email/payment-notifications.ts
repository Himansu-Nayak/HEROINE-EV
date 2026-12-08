import { EmailValidationError } from './email-errors';
import { sendTransactionalEmail } from './email-service';
import type { EmailDeliveryResult } from './email-types';

export interface VerifiedPaymentEvent {
  webhookVerified: boolean;
  paymentStatus: 'CAPTURED' | 'FAILED';
  orderReference: string;
  paymentId: string;
  amountInr: number;
  currency: string;
  customerEmail: string;
  customerName?: string;
  failureReason?: string;
}

export async function dispatchVerifiedPaymentNotification(
  event: VerifiedPaymentEvent
): Promise<EmailDeliveryResult> {
  if (!event.webhookVerified) {
    throw new EmailValidationError('Payment notification requires a verified payment webhook');
  }
  if (!event.orderReference.trim() || !event.paymentId.trim()) {
    throw new EmailValidationError('orderReference and paymentId are required');
  }
  if (event.currency.toUpperCase() !== 'INR' || !Number.isFinite(event.amountInr) || event.amountInr <= 0) {
    throw new EmailValidationError('Valid positive INR amount is required');
  }

  if (event.paymentStatus === 'CAPTURED') {
    return sendTransactionalEmail({
      templateId: 'payment-receipt',
      to: event.customerEmail,
      idempotencyKey: `payment-receipt:${event.paymentId}`,
      data: {
        referenceId: event.orderReference,
        fullName: event.customerName || 'Rider',
        amountFormatted: `₹${event.amountInr.toLocaleString('en-IN')}`,
        currency: 'INR',
      },
    });
  }

  return sendTransactionalEmail({
    templateId: 'payment-failure',
    to: event.customerEmail,
    idempotencyKey: `payment-failure:${event.paymentId}`,
    data: {
      referenceId: event.orderReference,
      fullName: event.customerName || 'Rider',
      reason: event.failureReason || 'Payment authorization failed',
    },
  });
}
