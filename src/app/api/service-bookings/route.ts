import { NextRequest, NextResponse } from 'next/server';
import { serviceBookingSchema } from '@/lib/validation';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = serviceBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const ticketId = `SVC-${Math.floor(10000 + Math.random() * 89999)}`;
    return NextResponse.json({
      ok: true,
      prototypeMode: true,
      ticketId,
      booking: { ...parsed.data, ticketId, status: 'PROTOTYPE_SCHEDULED', createdAt: new Date().toISOString() },
      notice: 'Prototype service slot recorded. Live Automotive Cloud workshop sync pending.',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
