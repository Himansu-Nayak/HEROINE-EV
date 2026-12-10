import { NextRequest, NextResponse } from 'next/server';
import { serviceBookingSchema } from '@/lib/validation';
import { buildBackendErrorResponse, forwardToBackend } from '@/lib/api/backend-proxy';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = serviceBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const message =
      `Service Booking | Model: ${d.vehicleModel} | VIN/Reg: ${d.registrationOrVin} | Type: ${d.serviceType} | Hub: ${d.centreName} | Date: ${d.date} ${d.timeSlot}${d.notes ? ` | Notes: ${d.notes}` : ''}`.slice(
        0,
        1000
      );

    const upstream = await forwardToBackend(request, '/inquiries', {
      topic: `[SERVICE_BOOKING] ${d.serviceType}`.slice(0, 80),
      fullName: d.fullName,
      email: d.email,
      phone: d.phone,
      city: d.centreName.slice(0, 80),
      message,
    });

    if (!upstream.ok) {
      return buildBackendErrorResponse(upstream.status, upstream.data);
    }

    const receipt = (upstream.data.data || {}) as Record<string, unknown>;
    return NextResponse.json(
      {
        ok: true,
        persisted: true,
        ticketId: String(receipt.leadId || ''),
        booking: {
          ...d,
          ticketId: String(receipt.leadId || ''),
          status: String(receipt.status || 'NEW'),
          createdAt: receipt.createdAt || new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request body' }, { status: 400 });
  }
}
