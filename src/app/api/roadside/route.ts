import { NextRequest, NextResponse } from 'next/server';
import { roadsideSchema } from '@/lib/validation';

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

    const dispatchId = `SOS-${Math.floor(1000 + Math.random() * 8999)}`;
    return NextResponse.json({
      ok: true,
      prototypeMode: true,
      dispatchId,
      dispatch: {
        ...parsed.data,
        dispatchId,
        status: 'PROTOTYPE_TRIAGED',
        createdAt: new Date().toISOString(),
      },
      notice:
        'Prototype SOS triage created. In a real roadside emergency, contact local emergency services or your authorized roadside desk.',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
