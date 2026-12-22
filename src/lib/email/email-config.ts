import { EmailConfigError } from './email-errors';

export interface EmailRuntimeConfig {
  configured: boolean;
  apiKeyPresent: boolean;
  fromEmail: string;
  replyTo: string;
  webhookSecretPresent: boolean;
  adminNotificationEmail: string;
  siteUrl: string;
  missingVars: string[];
}

const DEFAULT_FROM = 'HEROINE-EV <no-reply@heroineev.com>';
const DEFAULT_REPLY_TO = 'concierge@heroineev.com';
const VERIFIED_DOMAINS = new Set(['heroineev.com']);

const AUTHORIZED_DEALER_EMAILS: Record<string, string> = {
  bhubaneswar: 'bhubaneswar@heroineev.com',
  cuttack: 'cuttack@heroineev.com',
  rourkela: 'rourkela@heroineev.com',
  sambalpur: 'sambalpur@heroineev.com',
  puri: 'puri@heroineev.com',
  berhampur: 'berhampur@heroineev.com',
};

export function extractDomain(address: string): string {
  const match = /<([^>]+)>/.exec(address);
  const email = (match ? match[1] : address).trim().toLowerCase();
  const at = email.lastIndexOf('@');
  return at >= 0 ? email.slice(at + 1) : '';
}

export function isVerifiedSenderIdentity(fromEmail: string): boolean {
  const domain = extractDomain(fromEmail);
  return VERIFIED_DOMAINS.has(domain);
}

export function getEmailConfig(): EmailRuntimeConfig {
  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM;
  const replyTo = process.env.RESEND_REPLY_TO?.trim() || DEFAULT_REPLY_TO;
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET?.trim() || '';
  const adminNotificationEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || '';
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://heroineev.com';

  const missingVars: string[] = [];
  if (!apiKey) missingVars.push('RESEND_API_KEY');
  if (!process.env.RESEND_FROM_EMAIL?.trim()) missingVars.push('RESEND_FROM_EMAIL');
  if (!webhookSecret) missingVars.push('RESEND_WEBHOOK_SECRET');
  if (!adminNotificationEmail) missingVars.push('ADMIN_NOTIFICATION_EMAIL');

  const apiKeyValidFormat = apiKey.startsWith('re_') && apiKey.length >= 16;
  const senderValid = isVerifiedSenderIdentity(fromEmail);

  return {
    configured: apiKeyValidFormat && senderValid,
    apiKeyPresent: Boolean(apiKey),
    fromEmail,
    replyTo,
    webhookSecretPresent: Boolean(webhookSecret),
    adminNotificationEmail,
    siteUrl,
    missingVars,
  };
}

export function assertEmailConfigured(): { apiKey: string; config: EmailRuntimeConfig } {
  const config = getEmailConfig();
  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  if (!apiKey) {
    throw new EmailConfigError('RESEND_API_KEY is not configured');
  }
  if (!apiKey.startsWith('re_') || apiKey.length < 16) {
    throw new EmailConfigError('RESEND_API_KEY has invalid format');
  }
  if (!isVerifiedSenderIdentity(config.fromEmail)) {
    throw new EmailConfigError('RESEND_FROM_EMAIL must use a verified heroineev.com domain');
  }
  return { apiKey, config };
}

export function resolveAuthorizedDealerEmail(dealerSlug?: string): string | null {
  if (!dealerSlug) return null;
  const normalized = dealerSlug.trim().toLowerCase();
  return AUTHORIZED_DEALER_EMAILS[normalized] || null;
}

export function resolveAuthorizedAdminEmail(): string | null {
  const raw = process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || '';
  if (!raw || !raw.includes('@')) return null;
  return raw.toLowerCase();
}
