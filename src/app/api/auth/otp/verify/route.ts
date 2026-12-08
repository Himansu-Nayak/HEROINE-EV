import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyEmailOtp } from '@/lib/email/otp-service';

const verifyOtpSchema = z.object({
  email: z.string().email(),
  otpCode: z.string().regex(/^\d{6}$/, '6-digit OTP is required'),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Invalid verification request' },
        { status: 400 }
      );
    }

    const res = await verifyEmailOtp({
      email: parsed.data.email,
      otpCode: parsed.data.otpCode,
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: 'Invalid or expired verification code' },
        { status: 401 }
      );
    }

    return NextResponse.json({ ok: true, verified: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
