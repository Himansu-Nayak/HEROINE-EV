import { NextRequest, NextResponse } from 'next/server';
import { reservationSchema } from '@/lib/validation';
import { buildConfigurationSummary } from '@/lib/configurator/engine';
import { verifyOtpVerificationToken } from '@/lib/email/otp-service';
import { buildBackendErrorResponse, forwardToBackend } from '@/lib/api/backend-proxy';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = reservationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const verificationToken = (body as { verificationToken?: string }).verificationToken;
    const requiresOtpGrant =
      process.env.NODE_ENV === 'production' &&
      process.env.NEXT_PUBLIC_PROTOTYPE_MODE === 'false';
    if (requiresOtpGrant && !verificationToken) {
      return NextResponse.json(
        { ok: false, error: 'OTP verification grant is required for reservation submission.' },
        { status: 401 }
      );
    }
    if (verificationToken) {
      const fastCheck = verifyOtpVerificationToken({
        token: verificationToken,
        email: parsed.data.email,
        purpose: 'RESERVATION',
      });
      if (!fastCheck.valid) {
        return NextResponse.json(
          { ok: false, error: fastCheck.reason || 'Invalid OTP verification token' },
          { status: 401 }
        );
      }
    }

    const configSummary = buildConfigurationSummary({
      vehicleId: parsed.data.modelId,
      finishId: parsed.data.colorwayId,
    });

    const d = parsed.data;
    const upstream = await forwardToBackend(request, '/reservations', {
      vehicleSlug: d.modelId,
      colorwaySlug: d.colorwayId,
      city: d.city,
      fullName: d.fullName,
      email: d.email,
      phone: d.phone,
      acceptTerms: d.consent,
    });

    if (!upstream.ok) {
      return buildBackendErrorResponse(upstream.status, upstream.data);
    }

    const reservation = (upstream.data.data || {}) as Record<string, unknown>;
    return NextResponse.json(
      {
        ok: true,
        persisted: true,
        reservationId: String(reservation.reservationCode || reservation.id || ''),
        configSummary,
        reservation,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
