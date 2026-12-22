import { NextRequest, NextResponse } from 'next/server';
import { roadsideSchema } from '@/lib/validation';
import { buildBackendErrorResponse, forwardToBackend } from '@/lib/api/backend-proxy';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = roadsideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const message =
      `Roadside SOS | Incident: ${d.incidentType} | VIN/Reg: ${d.vinOrReg} | Location: ${d.locationText} | SafeLocation: ${d.isSafeLocation}`.slice(
        0,
        1000
      );

    const upstream = await forwardToBackend(request, '/inquiries', {
      topic: `[ROADSIDE_SOS] ${d.incidentType}`.slice(0, 80),
      fullName: `Roadside Dispatch (${d.vinOrReg})`.slice(0, 120),
      email: 'roadside-dispatch@heroineev.com',
      phone: d.phone,
      city: d.locationText.slice(0, 80),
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
        dispatchId: String(receipt.leadId || ''),
        dispatch: {
          ...d,
          dispatchId: String(receipt.leadId || ''),
          status: String(receipt.status || 'NEW'),
          createdAt: receipt.createdAt || new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
