import { Resend } from 'resend';
import { assertEmailConfigured } from './email-config';

export interface ResendSendArgs {
  from: string;
  to: string[];
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
}

export interface ResendTransport {
  send(args: ResendSendArgs, options?: { idempotencyKey?: string }): Promise<{
    id?: string;
    error?: { name?: string; message?: string; statusCode?: number } | null;
  }>;
}

let cachedClient: Resend | null = null;
let cachedApiKey = '';
let mockTransport: ResendTransport | null = null;

export function setMockResendTransport(transport: ResendTransport | null) {
  mockTransport = transport;
}

export function getResendTransport(): ResendTransport {
  if (mockTransport) return mockTransport;
  const { apiKey } = assertEmailConfigured();
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new Resend(apiKey);
    cachedApiKey = apiKey;
  }
  const client = cachedClient;
  return {
    async send(args, options) {
      const res = await client.emails.send(
        {
          from: args.from,
          to: args.to,
          replyTo: args.replyTo,
          subject: args.subject,
          html: args.html,
          text: args.text,
          headers: args.headers,
        },
        options?.idempotencyKey ? { idempotencyKey: options.idempotencyKey } : undefined
      );
      return {
        id: res.data?.id,
        error: res.error
          ? {
              name: res.error.name,
              message: res.error.message,
              statusCode: (res.error as { statusCode?: number }).statusCode,
            }
          : null,
      };
    },
  };
}
