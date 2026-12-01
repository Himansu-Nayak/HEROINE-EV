import { NextRequest, NextResponse } from 'next/server';
import { testRideSchema } from '@/lib/validation';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = testRideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || 'Validation failed',
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const passCode = `HRN-${Math.floor(100 + Math.random() * 899)}-${parsed.data.modelId
      .slice(0, 3)
      .toUpperCase()}`;

    return NextResponse.json({
      ok: true,
      prototypeMode: true,
      passCode,
      booking: {
        ...parsed.data,
        passCode,
        status: 'PROTOTYPE_CONFIRMED',
        createdAt: new Date().toISOString(),
      },
      notice:
        'Prototype booking recorded locally. Live dealer calendar DMS integration is pending backend connection.',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
