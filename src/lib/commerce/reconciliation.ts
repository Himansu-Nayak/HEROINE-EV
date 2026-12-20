import type { PaymentStatus } from './state-machine';

export type ReconciliationDiscrepancyType =
  | 'NONE'
  | 'MISSING_WEBHOOK'
  | 'DUPLICATE_PAYMENT'
  | 'AMOUNT_MISMATCH'
  | 'CURRENCY_MISMATCH'
  | 'DELAYED_PAYMENT'
  | 'REFUND_MISMATCH'
  | 'PAYMENT_MAPPING_MISMATCH';

export interface ReconciliationInput {
  orderRef: string;
  orderExpectedAmountInr: number;
  orderCurrency: string;
  payments: Array<{
    paymentRef: string;
    status: PaymentStatus;
    amountInr: number;
    currency: string;
    providerTransactionId?: string | null;
    webhookVerifiedCount: number;
    refundedAmountInr?: number;
  }>;
}

export interface ReconciliationFinding {
  orderRef: string;
  discrepancyType: ReconciliationDiscrepancyType;
  requiresManualReview: boolean;
  summary: string;
}

export function reconcileOrderPayments(input: ReconciliationInput): ReconciliationFinding {
  const successful = input.payments.filter((p) => p.status === 'SUCCESS');
  if (successful.length > 1) {
    return {
      orderRef: input.orderRef,
      discrepancyType: 'DUPLICATE_PAYMENT',
      requiresManualReview: true,
      summary: `${successful.length} successful payments recorded for order ${input.orderRef}.`,
    };
  }

  for (const p of input.payments) {
    if (p.currency !== input.orderCurrency) {
      return {
        orderRef: input.orderRef,
        discrepancyType: 'CURRENCY_MISMATCH',
        requiresManualReview: true,
        summary: `Currency mismatch on ${p.paymentRef}: expected ${input.orderCurrency}, got ${p.currency}.`,
      };
    }
    if (p.amountInr !== input.orderExpectedAmountInr) {
      return {
        orderRef: input.orderRef,
        discrepancyType: 'AMOUNT_MISMATCH',
        requiresManualReview: true,
        summary: `Amount mismatch on ${p.paymentRef}: expected ${input.orderExpectedAmountInr}, got ${p.amountInr}.`,
      };
    }
    if (p.status === 'SUCCESS' && p.webhookVerifiedCount === 0) {
      return {
        orderRef: input.orderRef,
        discrepancyType: 'MISSING_WEBHOOK',
        requiresManualReview: true,
        summary: `Payment ${p.paymentRef} marked SUCCESS without a verified gateway webhook event.`,
      };
    }
    if ((p.refundedAmountInr ?? 0) > p.amountInr) {
      return {
        orderRef: input.orderRef,
        discrepancyType: 'REFUND_MISMATCH',
        requiresManualReview: true,
        summary: `Refunded amount exceeds captured amount on ${p.paymentRef}.`,
      };
    }
  }

  return {
    orderRef: input.orderRef,
    discrepancyType: 'NONE',
    requiresManualReview: false,
    summary: 'Order and payment records reconciled cleanly.',
  };
}
