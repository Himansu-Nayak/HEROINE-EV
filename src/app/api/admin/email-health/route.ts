import { NextRequest, NextResponse } from 'next/server';
import { getEmailConfig } from '@/lib/email/email-config';
import { getEmailObservabilitySnapshot } from '@/lib/email/email-store';
import { EMAIL_TEMPLATE_IDS } from '@/lib/email/email-templates';

async function isAuthorizedAdmin(request: NextRequest): Promise<boolean> {
  const cookieHeader = request.headers.get('cookie') || '';
  if (!cookieHeader.includes('heroine_session=') && !request.headers.get('x-admin-session-verified')) {
    return false;
  }

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (!apiBase || apiBase.includes('localhost')) {
    // When backend is configured in production, verify role via /api/v1/auth/me
    if (!cookieHeader.includes('heroine_session=')) return false;
  }

  if (apiBase && cookieHeader.includes('heroine_session=')) {
    try {
      const resp = await fetch(`${apiBase.replace(/\/+$/, '')}/auth/me`, {
        headers: { cookie: cookieHeader },
        cache: 'no-store',
      });
      if (!resp.ok) return false;
      const body = (await resp.json()) as {
        data?: { roles?: string[] };
      };
      const roles = body.data?.roles || [];
      return roles.includes('ADMIN') || roles.includes('DEALER_ADMIN');
    } catch {
      return false;
    }
  }

  return false;
}

export async function GET(request: NextRequest) {
  const authorized = await isAuthorizedAdmin(request);
  if (!authorized) {
    return NextResponse.json({ ok: false, error: 'Admin authentication required' }, { status: 401 });
  }

  const cfg = getEmailConfig();
  const snapshot = await getEmailObservabilitySnapshot();

  return NextResponse.json({
    ok: true,
    configuration: {
      configured: cfg.configured,
      apiKeyPresent: cfg.apiKeyPresent,
      webhookSecretPresent: cfg.webhookSecretPresent,
      fromEmail: cfg.fromEmail,
      replyTo: cfg.replyTo,
      adminNotificationConfigured: Boolean(cfg.adminNotificationEmail),
      missingVars: cfg.missingVars,
    },
    templateCount: EMAIL_TEMPLATE_IDS.length,
    templates: EMAIL_TEMPLATE_IDS,
    observability: snapshot,
  });
}
