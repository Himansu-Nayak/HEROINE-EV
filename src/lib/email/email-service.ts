import { randomUUID } from 'node:crypto';
import {
  getEmailConfig,
  resolveAuthorizedAdminEmail,
  resolveAuthorizedDealerEmail,
} from './email-config';
import { EmailConfigError, EmailValidationError } from './email-errors';
import { findByIdempotencyKey, recordEmailEvent } from './email-store';
import { renderEmailTemplate } from './email-templates';
import type { EmailDeliveryResult, EmailTemplateId, SendEmailInput } from './email-types';
import { maskEmail, sendEmailInputSchema, senderIdentitySchema } from './email-validators';
import { getResendTransport } from './resend-client';

const MAX_ATTEMPTS = 3;

function isTransientError(statusCode?: number, name?: string): boolean {
  if (statusCode === 429 || (statusCode !== undefined && statusCode >= 500)) return true;
  return name === 'rate_limit_exceeded' || name === 'internal_server_error';
}

export async function sendTransactionalEmail(input: SendEmailInput): Promise<EmailDeliveryResult> {
  const requestId = input.requestId || `req_${randomUUID().slice(0, 12)}`;

  const parsed = sendEmailInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new EmailValidationError(parsed.error.issues[0]?.message || 'Invalid email payload');
  }

  if (input.idempotencyKey) {
    const existing = await findByIdempotencyKey(input.idempotencyKey);
    if (existing) {
      return {
        ok: existing.status !== 'FAILED' && existing.status !== 'BOUNCED',
        status: existing.status,
        configured: true,
        messageId: existing.providerMessageId,
        requestId: existing.requestId,
        templateId: existing.templateId,
        deduplicated: true,
      };
    }
  }

  const config = getEmailConfig();
  if (!config.configured) {
    await recordEmailEvent({
      requestId,
      templateId: input.templateId,
      to: input.to,
      status: 'FAILED',
      idempotencyKey: input.idempotencyKey,
      errorCode: 'EMAIL_NOT_CONFIGURED',
    });
    return {
      ok: false,
      status: 'FAILED',
      configured: false,
      requestId,
      templateId: input.templateId,
      errorCode: 'EMAIL_NOT_CONFIGURED',
      errorMessage: 'Email service is not configured (missing or invalid server credentials)',
    };
  }

  const senderCheck = senderIdentitySchema.safeParse(config.fromEmail);
  if (!senderCheck.success) {
    throw new EmailConfigError(senderCheck.error.issues[0]?.message || 'Invalid sender identity');
  }

  const rendered = renderEmailTemplate(input.templateId, input.data, config.siteUrl);
  const transport = getResendTransport();

  let lastErrorCode = 'EMAIL_DELIVERY_ERROR';
  let lastErrorMessage = 'Failed to dispatch email';

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const resp = await transport.send(
        {
          from: config.fromEmail,
          to: [parsed.data.to],
          replyTo: parsed.data.replyTo || config.replyTo,
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
          headers: { 'X-Request-ID': requestId },
        },
        input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : undefined
      );

      if (!resp.error && resp.id) {
        await recordEmailEvent({
          requestId,
          templateId: input.templateId,
          to: parsed.data.to,
          status: 'SENT',
          providerMessageId: resp.id,
          idempotencyKey: input.idempotencyKey,
        });
        console.info(
          `[email] status=SENT template=${input.templateId} to=${maskEmail(parsed.data.to)} req=${requestId}`
        );
        return {
          ok: true,
          status: 'SENT',
          configured: true,
          messageId: resp.id,
          requestId,
          templateId: input.templateId,
        };
      }

      lastErrorCode = resp.error?.name || 'PROVIDER_ERROR';
      lastErrorMessage = resp.error?.message || 'Email provider rejected request';
      if (!isTransientError(resp.error?.statusCode, resp.error?.name) || attempt === MAX_ATTEMPTS) {
        break;
      }
    } catch (err) {
      lastErrorCode = err instanceof Error ? err.name : 'TRANSPORT_ERROR';
      lastErrorMessage = err instanceof Error ? err.message : 'Email transport failure';
      if (attempt === MAX_ATTEMPTS) break;
    }

    await new Promise((r) => setTimeout(r, 50 * attempt));
  }

  await recordEmailEvent({
    requestId,
    templateId: input.templateId,
    to: parsed.data.to,
    status: 'FAILED',
    idempotencyKey: input.idempotencyKey,
    errorCode: lastErrorCode,
  });
  console.warn(
    `[email] status=FAILED template=${input.templateId} code=${lastErrorCode} req=${requestId}`
  );
  return {
    ok: false,
    status: 'FAILED',
    configured: true,
    requestId,
    templateId: input.templateId,
    errorCode: lastErrorCode,
    errorMessage: lastErrorMessage,
  };
}

export async function sendAdminNotification(params: {
  eventName: string;
  referenceId: string;
  requestId?: string;
  idempotencyKey?: string;
}): Promise<EmailDeliveryResult | null> {
  const adminEmail = resolveAuthorizedAdminEmail();
  if (!adminEmail) return null;
  return sendTransactionalEmail({
    templateId: 'admin-operational-notification',
    to: adminEmail,
    requestId: params.requestId,
    idempotencyKey: params.idempotencyKey,
    data: {
      eventName: params.eventName,
      referenceId: params.referenceId,
    },
  });
}

export async function sendDealerNotification(params: {
  dealerSlug?: string;
  referenceId: string;
  city: string;
  requestId?: string;
  idempotencyKey?: string;
}): Promise<EmailDeliveryResult | null> {
  const dealerEmail = resolveAuthorizedDealerEmail(params.dealerSlug);
  if (!dealerEmail) return null;
  return sendTransactionalEmail({
    templateId: 'dealer-lead-notification',
    to: dealerEmail,
    requestId: params.requestId,
    idempotencyKey: params.idempotencyKey,
    data: {
      referenceId: params.referenceId,
      city: params.city,
    },
  });
}

export type { EmailTemplateId };
