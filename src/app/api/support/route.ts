import { NextRequest, NextResponse } from 'next/server';
import { supportTicketSchema } from '@/lib/validation';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = supportTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      prototypeMode: true,
      referenceId: `SUP-${Math.floor(10000 + Math.random() * 89999)}`,
      notice: 'Support inquiry logged in prototype mode (no CRM ticket backend connected).',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
