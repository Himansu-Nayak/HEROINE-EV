import { NextRequest, NextResponse } from 'next/server';
import { warrantyClaimSchema } from '@/lib/validation';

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

    const claimId = `WRN-${Math.floor(1000 + Math.random() * 8999)}`;
    return NextResponse.json({
      ok: true,
      prototypeMode: true,
      claimId,
      claim: { ...parsed.data, claimId, stage: 'Submitted (Prototype)', createdAt: new Date().toISOString() },
      notice: 'Prototype warranty claim logged. Final warranty terms to be confirmed.',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
