export type PaymentStatus =
  | 'INITIATED'
  | 'PENDING'
  | 'SUCCESS'
  | 'FAILED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'REFUND_PENDING'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED';

export type OrderStatus =
  | 'HOLD_PENDING'
  | 'PAYMENT_INITIATED'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REFUND_PENDING'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED';

const ALLOWED_PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  INITIATED: ['PENDING', 'SUCCESS', 'FAILED', 'EXPIRED', 'CANCELLED'],
  PENDING: ['SUCCESS', 'FAILED', 'EXPIRED', 'CANCELLED'],
  SUCCESS: ['REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'],
  FAILED: [],
  EXPIRED: [],
  CANCELLED: [],
  REFUND_PENDING: ['PARTIALLY_REFUNDED', 'REFUNDED', 'SUCCESS'],
  PARTIALLY_REFUNDED: ['REFUND_PENDING', 'REFUNDED'],
  REFUNDED: [],
};

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  HOLD_PENDING: ['PAYMENT_INITIATED', 'CONFIRMED', 'CANCELLED', 'EXPIRED'],
  PAYMENT_INITIATED: ['CONFIRMED', 'CANCELLED', 'EXPIRED', 'HOLD_PENDING'],
  CONFIRMED: ['REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED', 'CANCELLED'],
  CANCELLED: [],
  EXPIRED: [],
  REFUND_PENDING: ['PARTIALLY_REFUNDED', 'REFUNDED', 'CONFIRMED'],
  PARTIALLY_REFUNDED: ['REFUND_PENDING', 'REFUNDED'],
  REFUNDED: [],
};

export function canTransitionPaymentStatus(from: PaymentStatus, to: PaymentStatus): boolean {
  if (from === to) return true;
  return ALLOWED_PAYMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertPaymentTransition(from: PaymentStatus, to: PaymentStatus): void {
  if (!canTransitionPaymentStatus(from, to)) {
    throw new Error(`Invalid payment status transition: ${from} -> ${to}`);
  }
}

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  return ALLOWED_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertOrderTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransitionOrderStatus(from, to)) {
    throw new Error(`Invalid order status transition: ${from} -> ${to}`);
  }
}

export function isRefundEligible(status: PaymentStatus, capturedAmountInr: number, alreadyRefundedInr: number, requestedRefundInr: number): { eligible: boolean; reason?: string } {
  if (status !== 'SUCCESS' && status !== 'PARTIALLY_REFUNDED') {
    return { eligible: false, reason: `Payment in status ${status} is not eligible for refund.` };
  }
  if (requestedRefundInr <= 0) {
    return { eligible: false, reason: 'Refund amount must be positive.' };
  }
  const remaining = capturedAmountInr - alreadyRefundedInr;
  if (requestedRefundInr > remaining) {
    return { eligible: false, reason: `Requested refund (${requestedRefundInr}) exceeds refundable balance (${remaining}).` };
  }
  return { eligible: true };
}
