import { NextRequest, NextResponse } from 'next/server';
import { warrantyClaimSchema } from '@/lib/validation';
import { buildBackendErrorResponse, forwardToBackend } from '@/lib/api/backend-proxy';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = warrantyClaimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const message =
      `Warranty Claim | VIN: ${d.vin} | Category: ${d.category} | Odometer: ${d.odometerKm} km | Summary: ${d.issueSummary}`.slice(
        0,
        1000
      );

    const upstream = await forwardToBackend(request, '/inquiries', {
      topic: `[WARRANTY_CLAIM] ${d.category}`.slice(0, 80),
      fullName: `Warranty Owner (${d.vin})`.slice(0, 120),
      email: d.contactEmail,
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
        claimId: String(receipt.leadId || ''),
        claim: {
          ...d,
          claimId: String(receipt.leadId || ''),
          stage: String(receipt.status || 'NEW'),
          createdAt: receipt.createdAt || new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
