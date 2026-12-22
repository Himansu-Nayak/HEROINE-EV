import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { reservationSchema } from '@/lib/validation';
import { buildConfigurationSummary } from '@/lib/configurator/engine';
import { consumeOtpVerificationToken, verifyOtpVerificationToken } from '@/lib/email/otp-service';
import { createDurableReservationHold } from '@/lib/operations/durable-workflows';
import { isPostgresConfigured } from '@/lib/email/pg-pool';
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
    if (!verificationToken || typeof verificationToken !== 'string' || !verificationToken.trim()) {
      return NextResponse.json(
        { ok: false, error: 'OTP verification grant is required for reservation submission.' },
        { status: 401 }
      );
    }

    const useDirectPg = process.env.HEROINE_NEXT_PG_DIRECT === 'true' && isPostgresConfigured();
    if (useDirectPg || !isPostgresConfigured()) {
      // Consume the single-use grant directly when persisting via Next.js or in-memory unit tests.
      const grant = await consumeOtpVerificationToken({
        token: verificationToken,
        email: parsed.data.email,
        purpose: 'RESERVATION',
        operation: 'RESERVATION_SUBMIT',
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
        purpose: 'RESERVATION',
      });
      if (!check.valid) {
        return NextResponse.json(
          { ok: false, error: check.reason || 'Invalid or expired OTP verification grant' },
          { status: 401 }
        );
      }
    }

    const configSummary = buildConfigurationSummary({
      vehicleId: parsed.data.modelId,
      finishId: parsed.data.colorwayId,
    });

    if (process.env.HEROINE_NEXT_PG_DIRECT === 'true' && isPostgresConfigured()) {
      const hold = await createDurableReservationHold({
        email: parsed.data.email,
        fullName: parsed.data.fullName,
        city: parsed.data.city,
        vehicleSlug: configSummary.facts.vehicle.id,
        variantId: configSummary.facts.variant.id,
        colorwaySlug: configSummary.facts.finish.id,
        configRef: configSummary.configRef,
        verifiedBasePriceInr: configSummary.facts.verifiedBasePriceInr,
        quotationRequired: configSummary.unverified.quotationRequired,
        correlationId: request.headers.get('x-request-id') || randomUUID(),
      });
      if (!hold.ok) {
        return NextResponse.json({ ok: false, persisted: false, error: hold.error }, { status: hold.conflict ? 409 : 400 });
      }
      return NextResponse.json(
        {
          ok: true,
          persisted: true,
          reservationId: hold.reservationCode,
          verifiedBasePriceInr: configSummary.facts.verifiedBasePriceInr,
          configSummary,
        },
        { status: 201 }
      );
    }

    const d = parsed.data;
    const upstream = await forwardToBackend(request, '/reservations', {
      vehicleSlug: d.modelId,
      colorwaySlug: d.colorwayId,
      city: d.city,
      fullName: d.fullName,
      email: d.email,
      phone: d.phone,
      acceptTerms: d.consent,
      verificationToken,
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
        verifiedBasePriceInr: configSummary.facts.verifiedBasePriceInr,
        configSummary,
        reservation,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
