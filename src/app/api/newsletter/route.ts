import { NextRequest, NextResponse } from 'next/server';
import { newsletterSchema } from '@/lib/validation';
import { buildBackendErrorResponse, forwardToBackend } from '@/lib/api/backend-proxy';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || 'Invalid email address',
        },
        { status: 400 }
      );
    }

    const upstream = await forwardToBackend(request, '/inquiries', {
      topic: '[NEWSLETTER] Telemetry Dispatch',
      fullName: 'Newsletter Subscriber',
      email: parsed.data.email,
      message: `Telemetry dispatch subscription requested for ${parsed.data.email}.`,
    });

    if (!upstream.ok) {
      return buildBackendErrorResponse(upstream.status, upstream.data);
    }

    const receipt = (upstream.data.data || {}) as Record<string, unknown>;
    return NextResponse.json(
      {
        ok: true,
        persisted: true,
        referenceId: String(receipt.leadId || ''),
        email: parsed.data.email,
        subscribedAt: receipt.createdAt || new Date().toISOString(),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request payload' }, { status: 400 });
  }
}
