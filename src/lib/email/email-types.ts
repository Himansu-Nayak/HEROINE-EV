export type EmailTemplateId =
  | 'customer-welcome'
  | 'email-verification-otp'
  | 'password-reset'
  | 'test-ride-confirmation'
  | 'test-ride-reminder'
  | 'test-ride-cancellation'
  | 'reservation-confirmation'
  | 'reservation-status-update'
  | 'payment-receipt'
  | 'payment-failure'
  | 'service-booking-confirmation'
  | 'service-booking-update'
  | 'warranty-claim-acknowledgement'
  | 'roadside-assistance-acknowledgement'
  | 'support-ticket-acknowledgement'
  | 'newsletter-confirmation'
  | 'career-application-acknowledgement'
  | 'dealer-lead-notification'
  | 'admin-operational-notification'
  | 'account-security-alert';

export type EmailDeliveryStatus =
  | 'QUEUED'
  | 'SENT'
  | 'DELIVERED'
  | 'BOUNCED'
  | 'COMPLAINED'
  | 'FAILED';

export interface RenderedEmailContent {
  subject: string;
  html: string;
  text: string;
}

export interface SendEmailInput {
  templateId: EmailTemplateId;
  to: string;
  replyTo?: string;
  idempotencyKey?: string;
  requestId?: string;
  data: Record<string, string | number | boolean | undefined>;
}

export interface EmailDeliveryResult {
  ok: boolean;
  status: EmailDeliveryStatus;
  configured: boolean;
  messageId?: string;
  requestId: string;
  templateId: EmailTemplateId;
  errorCode?: string;
  errorMessage?: string;
  deduplicated?: boolean;
}

export interface EmailAuditRecord {
  id: string;
  requestId: string;
  templateId: EmailTemplateId;
  recipientMasked: string;
  status: EmailDeliveryStatus;
  providerMessageId?: string;
  idempotencyKey?: string;
  errorCode?: string;
  createdAt: string;
  updatedAt: string;
}
