import { NextRequest, NextResponse } from 'next/server';
import { supportTicketSchema } from '@/lib/validation';
import { buildBackendErrorResponse, forwardToBackend } from '@/lib/api/backend-proxy';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = supportTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const upstream = await forwardToBackend(request, '/inquiries', {
      topic: `[SUPPORT] ${parsed.data.topic}`.slice(0, 80),
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      message: parsed.data.message.slice(0, 1000),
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
        status: String(receipt.status || 'NEW'),
        createdAt: receipt.createdAt,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
