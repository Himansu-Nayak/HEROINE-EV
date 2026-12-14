import { NextRequest, NextResponse } from 'next/server';
import { testRideSchema } from '@/lib/validation';
import { verifyOtpVerificationToken } from '@/lib/email/otp-service';
import { buildBackendErrorResponse, forwardToBackend } from '@/lib/api/backend-proxy';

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

    const verificationToken = (body as { verificationToken?: string }).verificationToken;
    const requiresOtpGrant =
      process.env.NODE_ENV === 'production' &&
      process.env.NEXT_PUBLIC_PROTOTYPE_MODE === 'false';
    if (requiresOtpGrant && !verificationToken) {
      return NextResponse.json(
        { ok: false, error: 'OTP verification grant is required for test ride booking.' },
        { status: 401 }
      );
    }
    if (verificationToken) {
      const fastCheck = verifyOtpVerificationToken({
        token: verificationToken,
        email: parsed.data.email,
        purpose: 'TEST_RIDE',
      });
      if (!fastCheck.valid) {
        return NextResponse.json(
          { ok: false, error: fastCheck.reason || 'Invalid OTP verification token' },
          { status: 401 }
        );
      }
    }

    const d = parsed.data;
    const upstream = await forwardToBackend(request, '/test-rides', {
      vehicleSlug: d.modelId,
      variantName: d.variant,
      experienceMode: d.experienceMode,
      city: d.city,
      locationName: d.locationName,
      slotDate: d.date,
      slotTime: d.timeSlot,
      fullName: d.fullName,
      phone: d.phone,
      email: d.email,
      consent: d.consent,
    });

    if (!upstream.ok) {
      return buildBackendErrorResponse(upstream.status, upstream.data);
    }

    const booking = (upstream.data.data || {}) as Record<string, unknown>;
    return NextResponse.json(
      {
        ok: true,
        persisted: true,
        passCode: String(booking.passCode || ''),
        booking,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
