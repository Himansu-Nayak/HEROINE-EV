import { NextRequest, NextResponse } from 'next/server';
import { calculateAuthoritativePricing } from '@/lib/commerce/pricing-authority';
import { getPaymentGatewayStatus } from '@/lib/commerce/gateway-adapter';
import type { VehicleConfiguration } from '@/lib/configurator/types';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<VehicleConfiguration>;
    const gateway = getPaymentGatewayStatus();
    const pricing = calculateAuthoritativePricing(body, {
      gatewayConfigured: gateway.configured,
    });
    return NextResponse.json({
      ok: true,
      gateway,
      pricing,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Malformed pricing request body' },
      { status: 400 }
    );
  }
}
