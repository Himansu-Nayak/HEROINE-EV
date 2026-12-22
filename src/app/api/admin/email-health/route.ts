import { NextRequest, NextResponse } from 'next/server';
import { getEmailConfig } from '@/lib/email/email-config';
import { getEmailObservabilitySnapshot } from '@/lib/email/email-store';
import { EMAIL_TEMPLATE_IDS } from '@/lib/email/email-templates';
import { authorizeAdminSession } from '@/lib/auth/admin-session';

async function isAuthorizedAdmin(request: NextRequest): Promise<boolean> {
  const result = await authorizeAdminSession(request, ['ADMIN', 'DEALER_ADMIN']);
  return result.authorized;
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
