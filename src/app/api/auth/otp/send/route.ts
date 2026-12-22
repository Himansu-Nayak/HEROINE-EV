import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ALLOWED_OTP_PURPOSES, issueEmailOtp } from '@/lib/email/otp-service';
import { deriveClientIp } from '@/lib/http/client-ip';

const sendOtpSchema = z.object({
  email: z.string().email(),
  purpose: z.string().min(2).max(40).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = sendOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Valid email address is required' },
        { status: 400 }
      );
    }

    const normalizedPurpose = (parsed.data.purpose || 'LOGIN').trim().toUpperCase();
    if (!ALLOWED_OTP_PURPOSES.has(normalizedPurpose)) {
      return NextResponse.json(
        { ok: false, error: 'Unsupported OTP verification purpose' },
        { status: 400 }
      );
    }

    const clientIp = deriveClientIp(request.headers);
    const result = await issueEmailOtp({
      email: parsed.data.email,
      purpose: normalizedPurpose,
      clientIp,
    });

    if (result.rateLimited) {
      return NextResponse.json(
        { ok: false, error: result.message, retryAfterSec: result.cooldownRemainingSec },
        { status: 429 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: result.message,
      emailConfigured: Boolean(result.emailConfigured),
      persistenceMode: result.persistenceMode,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
