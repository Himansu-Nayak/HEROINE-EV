import { NextRequest, NextResponse } from 'next/server';
import { careerApplicationSchema } from '@/lib/validation';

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

    return NextResponse.json({
      ok: true,
      prototypeMode: true,
      applicationId: `ATS-${Math.floor(10000 + Math.random() * 89999)}`,
      notice: 'Prototype application captured (ATS integration pending).',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
