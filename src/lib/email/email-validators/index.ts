import { z } from 'zod';
import { isVerifiedSenderIdentity } from '../email-config';

const NO_HEADER_INJECTION = /^[^\r\n\0]+$/;

export const emailAddressSchema = z
  .string()
  .trim()
  .min(5, 'Email address is too short')
  .max(254, 'Email address is too long')
  .regex(NO_HEADER_INJECTION, 'Invalid characters in email address')
  .email('Invalid email address format');

export const senderIdentitySchema = z
  .string()
  .trim()
  .min(5)
  .max(320)
  .regex(NO_HEADER_INJECTION, 'Invalid characters in sender identity')
  .refine((val) => isVerifiedSenderIdentity(val), {
    message: 'Sender identity must belong to a verified heroineev.com domain',
  });

export const sendEmailInputSchema = z.object({
  templateId: z.string().min(1),
  to: emailAddressSchema,
  replyTo: emailAddressSchema.optional(),
  idempotencyKey: z.string().max(128).regex(NO_HEADER_INJECTION).optional(),
  requestId: z.string().max(64).regex(NO_HEADER_INJECTION).optional(),
  data: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.undefined()])),
});

export function maskEmail(email: string): string {
  const clean = email.trim().toLowerCase();
  const at = clean.indexOf('@');
  if (at <= 1) return '***';
  return `${clean[0]}***${clean.slice(at)}`;
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
