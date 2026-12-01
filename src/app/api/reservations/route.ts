import { NextRequest, NextResponse } from 'next/server';
import { reservationSchema } from '@/lib/validation';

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

    const reservationId = `RES-${Math.floor(100000 + Math.random() * 899999)}`;
    return NextResponse.json({
      ok: true,
      prototypeMode: true,
      reservationId,
      reservation: {
        ...parsed.data,
        reservationId,
        status: 'PROTOTYPE_HELD',
        createdAt: new Date().toISOString(),
      },
      notice:
        'Prototype reservation configuration saved locally. Payment gateway and VIN allocation require production backend.',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
