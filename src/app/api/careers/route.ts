import { NextRequest, NextResponse } from 'next/server';
import { careerApplicationSchema } from '@/lib/validation';
import { buildBackendErrorResponse, forwardToBackend } from '@/lib/api/backend-proxy';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = careerApplicationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const { roleId, fullName, email, portfolioUrl, note } = parsed.data;
    const message = `Role: ${roleId}${portfolioUrl ? ` | Portfolio: ${portfolioUrl}` : ''} | Note: ${note}`.slice(0, 1000);

    const upstream = await forwardToBackend(request, '/inquiries', {
      topic: `[CAREERS] ${roleId}`.slice(0, 80),
      fullName,
      email,
      message,
    });

    if (!upstream.ok) {
      return buildBackendErrorResponse(upstream.status, upstream.data);
    }

    const receipt = (upstream.data.data || {}) as Record<string, unknown>;
    return NextResponse.json(
      {
        ok: true,
        persisted: true,
        applicationId: String(receipt.leadId || ''),
        status: String(receipt.status || 'NEW'),
        createdAt: receipt.createdAt,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
