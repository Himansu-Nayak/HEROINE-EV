import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { issueDurableOtpVerificationToken, verifyEmailOtp } from '@/lib/email/otp-service';

const verifyOtpSchema = z.object({
  email: z.string().email(),
  otpCode: z.string().regex(/^\d{6}$/, '6-digit OTP is required'),
  purpose: z.string().min(2).max(40).optional(),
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

    const purpose = (parsed.data.purpose || 'LOGIN').trim().toUpperCase();
    const res = await verifyEmailOtp({
      email: parsed.data.email,
      otpCode: parsed.data.otpCode,
      purpose,
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: 'Invalid or expired verification code' },
        { status: 401 }
      );
    }

    const verificationToken = await issueDurableOtpVerificationToken({
      email: parsed.data.email,
      purpose,
      challengeId: res.challengeId,
    });

    return NextResponse.json({
      ok: true,
      verified: true,
      purpose,
      verificationToken,
    });
  } catch (err) {
    if (err instanceof SyntaxError) {
      return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
    }
    return NextResponse.json(
      { ok: false, error: 'OTP verification service unavailable' },
      { status: 500 }
    );
  }
}
