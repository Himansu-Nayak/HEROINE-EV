import { NextRequest, NextResponse } from 'next/server';
import { processNotificationOutboxBatch } from '@/lib/email/outbox-service';
import { authorizeAdminSession } from '@/lib/auth/admin-session';

async function isAuthorizedOpsAdmin(request: NextRequest): Promise<boolean> {
  const result = await authorizeAdminSession(request, ['ADMIN', 'OPERATIONS_MANAGER']);
  return result.authorized;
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
