import { NextRequest, NextResponse } from 'next/server';
import { processNotificationOutboxBatch } from '@/lib/email/outbox-service';

async function isAuthorizedOpsAdmin(request: NextRequest): Promise<boolean> {
  const cookieHeader = request.headers.get('cookie') || '';
  if (!cookieHeader.includes('heroine_session=')) return false;
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (!apiBase) return false;

  try {
    const resp = await fetch(`${apiBase.replace(/\/+$/, '')}/auth/me`, {
      headers: { cookie: cookieHeader },
      cache: 'no-store',
    });
    if (!resp.ok) return false;
    const body = (await resp.json()) as { data?: { roles?: string[] } };
    const roles = body.data?.roles || [];
    return roles.includes('ADMIN') || roles.includes('OPERATIONS_MANAGER');
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const authorized = await isAuthorizedOpsAdmin(request);
  if (!authorized) {
    return NextResponse.json({ ok: false, error: 'Admin authentication required' }, { status: 401 });
  }

  try {
    const result = await processNotificationOutboxBatch({
      workerId: `admin-trigger-${process.pid}`,
      limit: 25,
    });
    return NextResponse.json({ ok: true, result });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Outbox processing failed' },
      { status: 500 }
    );
  }
}
