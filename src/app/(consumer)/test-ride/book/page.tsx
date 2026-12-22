'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { VEHICLES } from '@/data/vehicles';
import {
  fetchDealers,
  type DealerView,
  type TestRideView,
} from '@/lib/api/endpoints/business';
import { UnifiedOtpPanel } from '@/components/auth/UnifiedOtpPanel';
import { fetchVehicles } from '@/lib/api/endpoints/vehicles';
import type { VehicleSummaryDto } from '@/lib/api/types';
import { Container } from '@/components/ui/Container';
import { StitchImage } from '@/components/ui/StitchImage';
import { phoneRegex } from '@/lib/validation';

const PREFERRED_TIME_WINDOWS = [
  '09:30 AM (Preferred)',
  '11:00 AM (Preferred)',
  '01:30 PM (Preferred)',
  '03:30 PM (Preferred)',
  '05:30 PM (Preferred)',
];

const VARIANTS: Record<string, string[]> = {
  'pulse-s': ['Pulse S // Hyper Dual-Pack', 'Pulse S // Track Carbon Spec'],
  'apex-gt': ['Apex GT // Tri-Modular Touring', 'Apex GT // Aero Shield Edition'],
  'veloce-urban': ['Veloce Urban // Single-Cell City', 'Veloce Urban // Dual-Range'],
};

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const BOOKING_STEPS = [
  { num: 1, label: 'Vehicle & Trim' },
  { num: 2, label: 'Studio or Doorstep' },
  { num: 3, label: 'Schedule' },
  { num: 4, label: 'Rider Details' },
] as const;

function TestRideBookContent() {
  const searchParams = useSearchParams();
  const requestedModel = searchParams.get('model') || '';
  const initialModel = VEHICLES.some((v) => v.id === requestedModel) ? requestedModel : 'pulse-s';
  const initialStudio = searchParams.get('studio') || '';
  const initialCity = (searchParams.get('city') || '').split('·')[0].trim() || 'Bhubaneswar';

  const [vehicles, setVehicles] = useState<VehicleSummaryDto[]>([]);
  const [dealers, setDealers] = useState<DealerView[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [step, setStep] = useState(1);
  const [vehicleSlug, setVehicleSlug] = useState(initialModel);
  const [variantName, setVariantName] = useState(VARIANTS[initialModel]?.[0] || VARIANTS['pulse-s'][0]);
  const [experienceMode, setExperienceMode] = useState<'studio' | 'doorstep'>('studio');
  const [dealerSlug, setDealerSlug] = useState(initialStudio);
  const [city, setCity] = useState(initialCity);
  const [doorstepAddress, setDoorstepAddress] = useState('');
  const [slotDate, setSlotDate] = useState(getTomorrowIso);
  const [slotTime, setSlotTime] = useState(PREFERRED_TIME_WINDOWS[1]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<TestRideView | null>(null);
  const [verificationToken, setVerificationToken] = useState('');

  useEffect(() => {
    Promise.all([
      fetchVehicles().catch(() => []),
      fetchDealers().catch(() => []),
    ]).then(([vList, dList]) => {
      setVehicles(vList);
      setDealers(dList);
      if (dList.length > 0) {
        const studioMatch = initialStudio
          ? dList.find((d) => d.slug === initialStudio)
          : undefined;
        const cityMatch = dList.find(
          (d) => d.city.toLowerCase() === initialCity.toLowerCase()
        );
        const matched = studioMatch || cityMatch || dList[0];
        setDealerSlug(matched.slug);
        setCity(matched.city);
      }
      setLoadingCatalog(false);
    });
  }, [initialStudio, initialCity]);

  const activeDealer = dealers.find((d) => d.slug === dealerSlug) || dealers[0];
  const staticVehicle = VEHICLES.find((v) => v.id === vehicleSlug) || VEHICLES[0];
  const activeVehicle = vehicles.find((v) => v.slug === vehicleSlug);

  function handleVehicleSelect(slug: string) {
    setVehicleSlug(slug);
    setVariantName(VARIANTS[slug]?.[0] || 'Standard');
  }

  function handleDealerSelect(slug: string) {
    setDealerSlug(slug);
    const d = dealers.find((item) => item.slug === slug);
    if (d) setCity(d.city);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || confirmed) return;
    setError('');

    const locationName =
      experienceMode === 'studio'
        ? activeDealer?.name || 'Odisha Test Ride Concierge (Location Confirmed After Enquiry)'
        : doorstepAddress.trim();

    if (experienceMode === 'doorstep' && locationName.length < 4) {
      setError('Enter your doorstep address (at least 4 characters).');
      return;
    }
    if (!slotDate) {
      setError('Select a preferred appointment date.');
      return;
    }
    if (fullName.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (!phoneRegex.test(phone.trim())) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (!consent) {
      setError('Please confirm consent to schedule your test ride.');
      return;
    }
    if (!verificationToken) {
      setError('Verify your email with the 6-digit OTP code before confirming your test ride.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/test-rides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId: vehicleSlug,
          variant: variantName,
          experienceMode,
          city,
          locationName,
          dealerSlug: experienceMode === 'studio' ? dealerSlug : undefined,
          date: slotDate,
          timeSlot: slotTime,
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          consent,
          verificationToken,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        passCode?: string;
      };
      if (!res.ok || !json.ok || !json.passCode) {
        throw new Error(json.error || 'Unable to schedule test ride.');
      }
      setConfirmed({
        id: json.passCode,
        passCode: json.passCode,
        vehicleSlug,
        vehicleName: activeVehicle?.name || staticVehicle.name,
        variantName,
        experienceMode,
        city,
        locationName,
        slotDate,
        slotTime,
        fullName: fullName.trim(),
        status: 'SCHEDULED',
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to schedule test ride.');
    } finally {
      setSubmitting(false);
    }
  }

  const displayImage = staticVehicle.image;

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container className="max-w-5xl">
        <div className="mb-space-xl">
          <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
            Test Ride Booking // Preference-Based Scheduling
          </span>
          <h1 className="font-display-hero text-[2rem] md:text-display-hero text-pure-white uppercase mt-1">
            Schedule Your Test Ride
          </h1>
          <p className="text-sm text-telemetry-muted mt-2 max-w-2xl">
            Submit your preferred date and time window. Live slot capacity is not automated; the Odisha team confirms exact location details and availability after reviewing your request.
          </p>
        </div>

        {confirmed ? (
          <div role="status" className="p-space-xl rounded-2xl bg-surface-dark border border-primary space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-surface-border">
              <div>
                <span className="font-badge-pill text-xs text-primary uppercase">
                  Boarding Pass Generated
                </span>
                <h2 className="font-headline-lg text-pure-white uppercase mt-1">
                  {confirmed.passCode}
                </h2>
              </div>
              <span className="px-4 py-1.5 rounded-full bg-primary/15 border border-primary/40 text-primary font-badge-pill text-xs uppercase">
                Status: {confirmed.status}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-xs text-telemetry-muted uppercase block">Vehicle</span>
                <span className="text-pure-white font-semibold">{confirmed.vehicleName}</span>
                <span className="block text-xs text-on-surface-variant">{confirmed.variantName}</span>
              </div>
              <div>
                <span className="text-xs text-telemetry-muted uppercase block">Studio / Location</span>
                <span className="text-pure-white font-semibold">{confirmed.locationName}</span>
                <span className="block text-xs text-on-surface-variant">{confirmed.city} ({confirmed.experienceMode})</span>
              </div>
              <div>
                <span className="text-xs text-telemetry-muted uppercase block">Preferred Schedule</span>
                <span className="text-pure-white font-semibold">{confirmed.slotDate}</span>
                <span className="block text-xs text-on-surface-variant">{confirmed.slotTime}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={`/test-ride/pass?code=${encodeURIComponent(confirmed.passCode)}`}
                className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
              >
                View Boarding Pass
              </Link>
              <Link
                href="/account/bookings"
                className="px-6 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary"
              >
                My Account Bookings
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
            <form onSubmit={handleSubmit} noValidate className="lg:col-span-8 p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-6">
              {/* Step Indicator */}
              <div
                className="flex flex-wrap gap-2 pb-4 border-b border-surface-border"
                role="group"
                aria-label="Booking steps"
              >
                {BOOKING_STEPS.map(({ num, label }) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setStep(num)}
                    aria-current={step === num ? 'step' : undefined}
                    aria-label={`Step ${num} of ${BOOKING_STEPS.length}: ${label}`}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-badge-pill uppercase cursor-pointer ${
                      step === num
                        ? 'bg-primary text-deep-black'
                        : 'bg-surface-container-lowest border border-surface-border text-telemetry-muted'
                    }`}
                  >
                    Step {num}
                  </button>
                ))}
              </div>

              {error && (
                <div id="tr-error" role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
                  {error}
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <h2 className="font-headline-md text-pure-white uppercase">1. Select Vehicle &amp; Trim</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(vehicles.length > 0 ? vehicles : VEHICLES.map((v) => ({ slug: v.id, name: v.name, tagline: v.description }))).map((v) => (
                      <button
                        key={v.slug}
                        type="button"
                        aria-pressed={vehicleSlug === v.slug}
                        onClick={() => handleVehicleSelect(v.slug)}
                        className={`p-4 rounded-xl border text-left cursor-pointer ${
                          vehicleSlug === v.slug
                            ? 'border-primary bg-primary/10'
                            : 'border-surface-border bg-surface-container-lowest hover:border-outline'
                        }`}
                      >
                        <span className="font-headline-sm text-pure-white block">{v.name}</span>
                        <span className="text-xs text-telemetry-muted mt-1 block">{v.tagline}</span>
                      </button>
                    ))}
                  </div>

                  <div>
                    <label htmlFor="tr-variant" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                      Trim / Variant
                    </label>
                    <select
                      id="tr-variant"
                      value={variantName}
                      onChange={(e) => setVariantName(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                    >
                      {(VARIANTS[vehicleSlug] || ['Standard']).map((vr) => (
                        <option key={vr} value={vr}>
                          {vr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
                  >
                    Continue to Studio
                  </button>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <h2 className="font-headline-md text-pure-white uppercase">2. Select Studio or Doorstep</h2>
                  <div className="flex gap-3">
                    {(['studio', 'doorstep'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={experienceMode === mode}
                        onClick={() => setExperienceMode(mode)}
                        className={`flex-1 py-3 px-4 rounded-xl border font-badge-pill text-xs uppercase cursor-pointer ${
                          experienceMode === mode
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-surface-border bg-surface-container-lowest text-telemetry-muted'
                        }`}
                      >
                        {mode === 'studio' ? 'Experience Studio' : 'Doorstep Concierge'}
                      </button>
                    ))}
                  </div>

                  {experienceMode === 'studio' ? (
                    <div>
                      <label htmlFor="tr-dealer" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                        Odisha Network Location {loadingCatalog ? '(Loading...)' : ''}
                      </label>
                      <select
                        id="tr-dealer"
                        value={dealerSlug}
                        onChange={(e) => handleDealerSelect(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                      >
                        {dealers.length === 0 ? (
                          <option value="">
                            No verified Odisha studios published yet — use Doorstep Concierge
                          </option>
                        ) : (
                          dealers.map((d) => (
                            <option key={d.slug} value={d.slug}>
                              {d.name} — {d.city}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="tr-city" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                          City
                        </label>
                        <input
                          id="tr-city"
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label htmlFor="tr-address" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                          Doorstep Address
                        </label>
                        <input
                          id="tr-address"
                          type="text"
                          value={doorstepAddress}
                          onChange={(e) => setDoorstepAddress(e.target.value)}
                          aria-invalid={
                            error !== '' &&
                            experienceMode === 'doorstep' &&
                            doorstepAddress.trim().length < 4
                          }
                          aria-describedby={error ? 'tr-error' : undefined}
                          placeholder="Street, Landmark, PIN"
                          className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-5 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
                    >
                      Continue to Schedule
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <h2 className="font-headline-md text-pure-white uppercase">3. Preferred Date &amp; Time Window</h2>
                  <p className="text-xs text-telemetry-muted">
                    Select your preferred date and time window. Exact slot availability is confirmed by the studio team.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="tr-date" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                        Preferred Date *
                      </label>
                      <input
                        id="tr-date"
                        type="date"
                        min={getTomorrowIso()}
                        aria-invalid={error !== '' && !slotDate}
                        aria-describedby={error ? 'tr-error' : undefined}
                        value={slotDate}
                        onChange={(e) => setSlotDate(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label htmlFor="tr-time" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                        Preferred Time Window *
                      </label>
                      <select
                        id="tr-time"
                        value={slotTime}
                        onChange={(e) => setSlotTime(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                      >
                        {PREFERRED_TIME_WINDOWS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-5 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
                    >
                      Continue to Rider Details
                    </button>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <h2 className="font-headline-md text-pure-white uppercase">4. Rider Information &amp; Review</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="tr-name" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                        Full Name *
                      </label>
                      <input
                        id="tr-name"
                        type="text"
                        required
                        aria-invalid={error !== '' && fullName.trim().length < 2}
                        aria-describedby={error ? 'tr-error' : undefined}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Aarav Mehta"
                        className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label htmlFor="tr-phone" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                        Mobile Number *
                      </label>
                      <input
                        id="tr-phone"
                        type="tel"
                        required
                        aria-invalid={error !== '' && !phoneRegex.test(phone.trim())}
                        aria-describedby={error ? 'tr-error' : undefined}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="9876543210"
                        className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="tr-email" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                        Email Address *
                      </label>
                      <input
                        id="tr-email"
                        type="email"
                        required
                        aria-invalid={
                          error !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
                        }
                        aria-describedby={error ? 'tr-error' : undefined}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="rider@example.com"
                        className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-3 text-xs text-on-surface-variant cursor-pointer">
                    <input
                      type="checkbox"
                      aria-invalid={error !== '' && !consent}
                      aria-describedby={error ? 'tr-error' : undefined}
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 accent-primary"
                    />
                    <span>
                      I confirm I hold a valid two-wheeler licence and consent to HEROINE-EV scheduling this test ride request.
                    </span>
                  </label>

                  <div className="pt-2">
                    <UnifiedOtpPanel
                      purpose="TEST_RIDE"
                      onVerified={(verifiedEmail, _district, token) => {
                        setEmail(verifiedEmail);
                        setVerificationToken(token || '');
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="px-5 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || !verificationToken}
                      className="px-8 py-3 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase hover:bg-brand-pink disabled:opacity-50 cursor-pointer"
                    >
                      {submitting ? 'Scheduling...' : 'Confirm Test Ride'}
                    </button>
                  </div>
                </div>
              )}
            </form>

            {/* Summary Sidebar */}
            <aside aria-label="Booking summary" className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl overflow-hidden border border-surface-border bg-surface-dark">
                <div className="h-44 bg-pure-white p-3 flex items-center justify-center">
                  <StitchImage src={displayImage} alt={staticVehicle.alt} className="max-h-36 w-auto object-contain" />
                </div>
                <div className="p-space-lg space-y-2 text-xs">
                  <span className="font-badge-pill text-[10px] text-primary uppercase">Booking Summary</span>
                  <h3 className="font-headline-sm text-pure-white">
                    {activeVehicle?.name || staticVehicle.name}
                  </h3>
                  <p className="text-telemetry-muted">{variantName}</p>
                  <div className="pt-2 border-t border-surface-border space-y-1 text-on-surface-variant">
                    <p>Mode: {experienceMode}</p>
                    <p>Location: {experienceMode === 'studio' ? activeDealer?.name || city : doorstepAddress || city}</p>
                    <p>Preferred: {slotDate} · {slotTime}</p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </Container>
    </div>
  );
}

export default function TestRideBookPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] bg-deep-black py-space-2xl">
          <Container className="max-w-5xl">
            <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
              Test Ride Booking // Preference-Based Scheduling
            </span>
            <h1 className="font-display-hero text-[2rem] md:text-display-hero text-pure-white uppercase mt-1">
              Schedule Your Test Ride
            </h1>
            <p className="text-sm text-telemetry-muted mt-2">Loading booking form…</p>
          </Container>
        </div>
      }
    >
      <TestRideBookContent />
    </Suspense>
  );
}
