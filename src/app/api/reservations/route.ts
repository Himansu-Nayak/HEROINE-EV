import { NextRequest, NextResponse } from 'next/server';
import { reservationSchema } from '@/lib/validation';
import { buildBackendErrorResponse, forwardToBackend } from '@/lib/api/backend-proxy';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = reservationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const upstream = await forwardToBackend(request, '/reservations', {
      vehicleSlug: d.modelId,
      colorwaySlug: d.colorwayId,
      city: d.city,
      fullName: d.fullName,
      email: d.email,
      phone: d.phone,
      acceptTerms: d.consent,
    });

    if (!upstream.ok) {
      return buildBackendErrorResponse(upstream.status, upstream.data);
    }

    const reservation = (upstream.data.data || {}) as Record<string, unknown>;
    return NextResponse.json(
      {
        ok: true,
        persisted: true,
        reservationId: String(reservation.reservationCode || reservation.id || ''),
        reservation,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
