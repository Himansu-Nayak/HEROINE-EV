'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { VEHICLES } from '@/data/vehicles';
import {
  buildConfigurationSummary,
  parseConfigFromSearchParams,
  serializeConfigToSearchParams,
} from '@/lib/configurator/engine';
import { calculateAuthoritativePricing } from '@/lib/commerce/pricing-authority';
import { formatInr } from '@/lib/formatters';
import {
  fetchDealers,
  type DealerView,
  type ReservationView,
} from '@/lib/api/endpoints/business';
import { UnifiedOtpPanel } from '@/components/auth/UnifiedOtpPanel';
import { Container } from '@/components/ui/Container';
import { StitchImage } from '@/components/ui/StitchImage';
import { phoneRegex } from '@/lib/validation';

function ReserveContent() {
  const searchParams = useSearchParams();
  const initialParsed = parseConfigFromSearchParams(searchParams);
  const initialCity = searchParams.get('city') || 'Bhubaneswar';

  const [dealers, setDealers] = useState<DealerView[]>([]);
  const [modelId, setModelId] = useState(initialParsed.configuration.vehicleId);
  const selectedModel = VEHICLES.find((v) => v.id === modelId) || VEHICLES[0];
  const [colorwayId, setColorwayId] = useState(initialParsed.configuration.finishId);
  const [accessoryIds, setAccessoryIds] = useState<string[]>(
    initialParsed.configuration.accessoryIds
  );
  const [city, setCity] = useState(initialCity);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [reservation, setReservation] = useState<ReservationView | null>(null);
  const [verificationToken, setVerificationToken] = useState('');

  useEffect(() => {
    fetchDealers().then(setDealers).catch(() => {});
  }, []);

  const activeColor =
    selectedModel.colorways.find((c) => c.id === colorwayId) || selectedModel.colorways[0];
  const configSummary = buildConfigurationSummary({
    vehicleId: selectedModel.id,
    variantId: `${selectedModel.id}-standard`,
    finishId: activeColor.id,
    accessoryIds,
  });
  const pricing = calculateAuthoritativePricing(configSummary.selections, {
    gatewayConfigured: false,
  });
  const configureHref = `/vehicles/configure?${serializeConfigToSearchParams(configSummary.selections).toString()}`;
  const cities =
    dealers.length > 0
      ? Array.from(new Set(dealers.map((d) => d.city)))
      : ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Sambalpur', 'Berhampur', 'Puri', 'Balasore'];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || reservation) return;
    setError('');

    if (fullName.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (!phoneRegex.test(phone.trim())) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!consent) {
      setError('Please acknowledge the non-payment allocation hold terms.');
      return;
    }
    if (!verificationToken) {
      setError('Verify your email with the 6-digit OTP code before submitting your reservation.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId: selectedModel.id,
          colorwayId: activeColor.id,
          city: city.trim(),
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          consent,
          verificationToken,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        reservationId?: string;
      };
      if (!res.ok || !json.ok || !json.reservationId) {
        throw new Error(json.error || 'Unable to submit reservation.');
      }
      setReservation({
        id: json.reservationId,
        reservationCode: json.reservationId,
        vehicleSlug: selectedModel.id,
        vehicleName: selectedModel.name,
        colorwaySlug: activeColor.id,
        city: city.trim(),
        fullName: fullName.trim(),
        status: 'HELD',
        holdExpiresAt: new Date(Date.now() + 72 * 3600_000).toISOString(),
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit reservation.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container>
        <div className="mb-space-xl">
          <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
            Chassis Allocation // Non-Payment Hold
          </span>
          <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase mt-1">
            Configure &amp; Reserve
          </h1>
          <p className="text-sm text-telemetry-muted mt-2 max-w-2xl">
            Place a non-payment allocation hold (<span className="font-mono text-primary">HELD</span>). No payment is collected online; final unit allocation is confirmed by our studio team.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-2xl overflow-hidden border border-surface-border bg-pure-white p-4 h-80 flex items-center justify-center">
              <StitchImage
                src={activeColor.image || selectedModel.image}
                alt={`${selectedModel.name} in ${activeColor.name}`}
                className="max-h-72 w-auto object-contain"
              />
            </div>

            <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-4">
              <div>
                <span id="select-model-label" className="font-label-data text-xs uppercase text-telemetry-muted block mb-2">
                  Select Model
                </span>
                <div
                  className="grid grid-cols-3 gap-2"
                  role="group"
                  aria-labelledby="select-model-label"
                >
                  {VEHICLES.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={modelId === v.id}
                      onClick={() => {
                        setModelId(v.id);
                        setColorwayId(v.colorways[0].id);
                        setAccessoryIds((prev) =>
                          buildConfigurationSummary({
                            vehicleId: v.id,
                            finishId: v.colorways[0].id,
                            accessoryIds: prev,
                          }).selections.accessoryIds
                        );
                      }}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-badge-pill uppercase cursor-pointer ${
                        modelId === v.id
                          ? 'bg-primary text-deep-black border-primary'
                          : 'bg-surface-container-lowest border-surface-border text-pure-white'
                      }`}
                    >
                      {v.name.replace('HEROINE ', '')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span id="select-colorway-label" className="font-label-data text-xs uppercase text-telemetry-muted block mb-2">
                  Colorway: {activeColor.name}
                </span>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-labelledby="select-colorway-label"
                >
                  {selectedModel.colorways.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={activeColor.id === c.id}
                      aria-label={`Select ${selectedModel.name} colorway ${c.name}`}
                      onClick={() => setColorwayId(c.id)}
                      className={`px-3 py-1.5 rounded-full border text-xs cursor-pointer flex items-center gap-2 ${
                        activeColor.id === c.id
                          ? 'border-primary text-pure-white bg-surface-container-lowest'
                          : 'border-surface-border text-telemetry-muted'
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full border border-pure-white/30" style={{ backgroundColor: c.hex }} />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="pt-3 border-t border-surface-border space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-telemetry-muted uppercase">Config Ref</span>
                  <span className="font-mono text-primary">{configSummary.configRef}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-telemetry-muted uppercase">Verified Ex-Showroom</span>
                  <span className="font-mono text-pure-white font-semibold">
                    {formatInr(configSummary.facts.verifiedBasePriceInr)}
                  </span>
                </div>
                {configSummary.facts.accessories.length > 0 && (
                  <div className="pt-1">
                    <span className="font-mono text-telemetry-muted uppercase block mb-1">
                      Attached Accessories ({configSummary.facts.accessories.length})
                    </span>
                    <ul className="space-y-1 text-on-surface-variant">
                      {configSummary.facts.accessories.map((a) => (
                        <li key={a.id} className="flex justify-between gap-2">
                          <span>{a.name}</span>
                          <span className="font-mono text-secondary">{a.priceFormatted}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {configSummary.unverified.quotationRequired && (
                  <p className="text-[11px] text-secondary">
                    Final studio quotation required for selected accessories.
                  </p>
                )}
                <div className="p-2.5 rounded-lg bg-deep-black border border-surface-border text-[11px] text-telemetry-muted space-y-1">
                  <div className="flex justify-between">
                    <span className="uppercase font-mono">Payment Mode</span>
                    <span className="font-mono text-primary">NON-PAYMENT HOLD (HELD)</span>
                  </div>
                  <p>{pricing.blockedReasons[pricing.blockedReasons.length - 1]}</p>
                </div>
                <Link
                  href={configureHref}
                  className="inline-block font-badge-pill text-[11px] uppercase text-primary hover:underline pt-1"
                >
                  Modify Configuration in Studio →
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 p-space-xl rounded-2xl bg-surface-dark border border-surface-border">
            {reservation ? (
              <div role="status" className="space-y-4">
                <span className="inline-block px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-primary font-badge-pill text-badge-pill uppercase">
                  Allocation Status: {reservation.status}
                </span>
                <h2 className="font-headline-lg text-pure-white uppercase">
                  {reservation.reservationCode}
                </h2>
                <p className="text-sm text-on-surface-variant">
                  Your non-payment allocation hold for <strong className="text-pure-white">{reservation.vehicleName}</strong> ({reservation.colorwaySlug}) in <strong className="text-pure-white">{reservation.city}</strong> has been recorded.
                </p>
                <p className="text-xs text-telemetry-muted">
                  No payment has been charged. This allocation hold reserves the vehicle and colorway only; any accessories discussed in configurator are finalized separately with our studio team.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/account/bookings"
                    className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
                  >
                    View in Account
                  </Link>
                  <Link
                    href="/test-ride/book"
                    className="px-6 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary"
                  >
                    Book Test Ride
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <h2 className="font-headline-md text-pure-white uppercase">Reservation Details</h2>

                {error && (
                  <div id="res-error" role="alert" className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="res-city" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                    Preferred Delivery City *
                  </label>
                  <select
                    id="res-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                  >
                    {!cities.includes(city) && <option value={city}>{city}</option>}
                    {cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="res-name" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="res-name"
                    type="text"
                    required
                    aria-invalid={error !== '' && fullName.trim().length < 2}
                    aria-describedby={error ? 'res-error' : undefined}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Mehta"
                    className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label htmlFor="res-email" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="res-email"
                    type="email"
                    required
                    aria-invalid={
                      error !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
                    }
                    aria-describedby={error ? 'res-error' : undefined}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rider@example.com"
                    className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label htmlFor="res-phone" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                    Mobile Number *
                  </label>
                  <input
                    id="res-phone"
                    type="tel"
                    required
                    aria-invalid={error !== '' && !phoneRegex.test(phone.trim())}
                    aria-describedby={error ? 'res-error' : undefined}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                  />
                </div>

                <label className="flex items-start gap-3 text-xs text-on-surface-variant cursor-pointer">
                  <input
                    type="checkbox"
                    aria-invalid={error !== '' && !consent}
                    aria-describedby={error ? 'res-error' : undefined}
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 accent-primary"
                  />
                  <span>
                    I understand this submits a non-payment allocation hold (HELD) and does not charge any booking fee.
                  </span>
                </label>

                <div className="pt-2">
                  <UnifiedOtpPanel
                    purpose="RESERVATION"
                    onVerified={(verifiedEmail, _district, token) => {
                      setEmail(verifiedEmail);
                      setVerificationToken(token || '');
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !verificationToken}
                  className="w-full py-3.5 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase hover:bg-brand-pink disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Submitting Hold...' : 'Submit Allocation Hold'}
                </button>
              </form>
            )}
          </div>
        </div>
      </Container>
    </div>
  );
}

export default function ReservePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] bg-deep-black py-space-2xl px-margin-mobile md:px-margin">
          <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase">
            Configure &amp; Reserve
          </h1>
        </div>
      }
    >
      <ReserveContent />
    </Suspense>
  );
}
