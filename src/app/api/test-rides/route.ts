import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { testRideSchema } from '@/lib/validation';
import { consumeOtpVerificationToken, verifyOtpVerificationToken } from '@/lib/email/otp-service';
import { createDurableTestRideBooking } from '@/lib/operations/durable-workflows';
import { isPostgresConfigured } from '@/lib/email/pg-pool';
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

    const todayIso = new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(parsed.data.date) || parsed.data.date < todayIso) {
      return NextResponse.json(
        { ok: false, error: 'Test ride slot date must be today or a future date (YYYY-MM-DD).' },
        { status: 400 }
      );
    }

    const verificationToken = (body as { verificationToken?: string }).verificationToken;
    if (!verificationToken || typeof verificationToken !== 'string' || !verificationToken.trim()) {
      return NextResponse.json(
        { ok: false, error: 'OTP verification grant is required for test ride booking.' },
        { status: 401 }
      );
    }

    const useDirectPg = process.env.HEROINE_NEXT_PG_DIRECT === 'true' && isPostgresConfigured();
    if (useDirectPg || !isPostgresConfigured()) {
      const grant = await consumeOtpVerificationToken({
        token: verificationToken,
        email: parsed.data.email,
        purpose: 'TEST_RIDE',
        operation: 'TEST_RIDE_SUBMIT',
      });
      if (!grant.valid) {
        return NextResponse.json(
          { ok: false, error: grant.reason || 'Invalid or already-used OTP verification grant' },
          { status: 401 }
        );
      }
    } else {
      const check = verifyOtpVerificationToken({
        token: verificationToken,
        email: parsed.data.email,
        purpose: 'TEST_RIDE',
      });
      if (!check.valid) {
        return NextResponse.json(
          { ok: false, error: check.reason || 'Invalid or expired OTP verification grant' },
          { status: 401 }
        );
      }
    }

    if (process.env.HEROINE_NEXT_PG_DIRECT === 'true' && isPostgresConfigured()) {
      const direct = await createDurableTestRideBooking({
        email: parsed.data.email,
        fullName: parsed.data.fullName,
        city: parsed.data.city,
        vehicleSlug: parsed.data.modelId,
        slotDate: parsed.data.date,
        slotTime: parsed.data.timeSlot,
        correlationId: request.headers.get('x-request-id') || randomUUID(),
      });
      if (!direct.ok) {
        return NextResponse.json(
          { ok: false, persisted: false, error: direct.error },
          { status: direct.conflict ? 409 : 400 }
        );
      }
      return NextResponse.json(
        {
          ok: true,
          persisted: true,
          passCode: direct.passCode,
        },
        { status: 201 }
      );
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
      verificationToken,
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
