import { NextRequest, NextResponse } from 'next/server';
import { calculateAuthoritativePricing } from '@/lib/commerce/pricing-authority';
import { getPaymentGatewayStatus, initiateGatewayPayment } from '@/lib/commerce/gateway-adapter';
import type { VehicleConfiguration } from '@/lib/configurator/types';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<VehicleConfiguration> & {
      orderRef?: string;
      customerEmail?: string;
      idempotencyKey?: string;
    };

    const gateway = getPaymentGatewayStatus();
    const pricing = calculateAuthoritativePricing(body, {
      gatewayConfigured: gateway.configured,
    });

    if (pricing.quotationRequired || pricing.totalPayableInr === null) {
      return NextResponse.json(
        {
          ok: false,
          errorCode: 'QUOTATION_REQUIRED',
          error: 'Online payment blocked: selected accessories require a studio quotation.',
          pricing,
        },
        { status: 422 }
      );
    }

    if (!gateway.configured) {
      return NextResponse.json(
        {
          ok: false,
          errorCode: 'GATEWAY_NOT_CONFIGURED',
          error: gateway.reason,
          pricing,
        },
        { status: 503 }
      );
    }

    // Fail closed before any live gateway adapter call unless authoritative
    // pricing explicitly marks the configuration as payment-eligible.
    if (!pricing.paymentEligible) {
      return NextResponse.json(
        {
          ok: false,
          errorCode: 'PRICING_NOT_ELIGIBLE',
          error: 'Online payment blocked: selected configuration is not eligible for payment.',
          pricing,
        },
        { status: 422 }
      );
    }

    const init = await initiateGatewayPayment({
      orderRef: body.orderRef || `ORD-${Date.now()}`,
      amountInr: pricing.totalPayableInr,
      currency: 'INR',
      idempotencyKey: body.idempotencyKey || `pay-${Date.now()}`,
      customerEmail: body.customerEmail || '',
    });

    return NextResponse.json(
      {
        ok: init.ok,
        errorCode: init.errorCode,
        error: init.message,
        pricing,
      },
      { status: init.ok ? 200 : 503 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Malformed payment initiation payload' },
      { status: 400 }
    );
  }
}
