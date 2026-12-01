import { NextRequest, NextResponse } from 'next/server';
import { newsletterSchema } from '@/lib/validation';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || 'Invalid email address',
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      prototypeMode: true,
      message: 'Telemetry dispatch subscription queued (prototype endpoint — no external email service connected).',
      email: parsed.data.email,
      subscribedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request payload' }, { status: 400 });
  }
}
