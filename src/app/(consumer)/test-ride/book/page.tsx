'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { VEHICLES } from '@/data/vehicles';
import { EXPERIENCE_STUDIOS } from '@/data/ecosystem';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import { testRideSchema } from '@/lib/validation';

const TIME_SLOTS = ['09:30 AM', '11:00 AM', '01:30 PM', '03:30 PM', '05:30 PM'];
const VARIANTS: Record<string, string[]> = {
  'pulse-s': ['Pulse S // Hyper Dual-Pack', 'Pulse S // Track Carbon Spec'],
  'apex-gt': ['Apex GT // Tri-Modular Touring', 'Apex GT // Aero Shield Edition'],
  'veloce-urban': ['Veloce Urban // Single-Cell City', 'Veloce Urban // Dual-Range'],
};

export default function TestRideBookPage() {
  const [step, setStep] = useState(1);
  const [modelId, setModelId] = useState('pulse-s');
  const [variant, setVariant] = useState(VARIANTS['pulse-s'][0]);
  const [experienceMode, setExperienceMode] = useState<'studio' | 'doorstep'>('studio');
  const [city, setCity] = useState('Bengaluru');
  const [locationName, setLocationName] = useState(EXPERIENCE_STUDIOS[0].name);
  const [date, setDate] = useState('2026-12-05');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedPass, setConfirmedPass] = useState<{
    passCode: string;
    notice: string;
  } | null>(null);

  const selectedVehicle = VEHICLES.find((v) => v.id === modelId) || VEHICLES[0];

  const handleModelChange = (id: string) => {
    setModelId(id);
    setVariant(VARIANTS[id]?.[0] || 'Standard');
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || confirmedPass) return; // prevent duplicate submissions

    setError('');
    const payload = {
      modelId,
      variant,
      experienceMode,
      city,
      locationName,
      date,
      timeSlot,
      fullName,
      phone,
      email,
      licenseNumber,
      consent,
    };

    const clientCheck = testRideSchema.safeParse(payload);
    if (!clientCheck.success) {
      setError(clientCheck.error.issues[0]?.message || 'Please check all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/test-rides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Booking submission failed.');
        setSubmitting(false);
        return;
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('heroine_latest_test_ride', JSON.stringify(data.booking));
      }
      setConfirmedPass({ passCode: data.passCode, notice: data.notice });
    } catch {
      setError('Network error while submitting prototype booking.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-space-xl">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-primary font-badge-pill text-badge-pill uppercase tracking-widest mb-2">
              Prototype Booking Flow // 4-Step Wizard
            </span>
            <h1 className="font-headline-lg text-headline-lg-mobile md:text-display-hero text-pure-white uppercase">
              RESERVE PILOT TELEMETRY
            </h1>
          </div>
          <Link
            href="/test-ride/pass"
            className="px-4 py-2 rounded-full border border-surface-border text-sm font-label-data uppercase text-on-surface hover:border-primary"
          >
            View Digital Pass →
          </Link>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-space-xl">
          {[
            { n: 1, label: '01 // Model & Trim' },
            { n: 2, label: '02 // Studio or Doorstep' },
            { n: 3, label: '03 // Date & Slot' },
            { n: 4, label: '04 // Rider Verification' },
          ].map((item) => (
            <button
              key={item.n}
              type="button"
              onClick={() => !confirmedPass && setStep(item.n)}
              className={`p-3 rounded-xl border text-left font-label-data text-label-data uppercase transition-all cursor-pointer ${
                step === item.n
                  ? 'border-primary bg-primary/10 text-primary'
                  : step > item.n
                    ? 'border-primary/40 bg-surface-dark text-pure-white'
                    : 'border-surface-border bg-surface-dark text-telemetry-muted'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-start">
          {/* Wizard Form */}
          <div className="lg:col-span-8 p-space-lg lg:p-space-xl rounded-2xl bg-surface-dark border border-surface-border">
            {confirmedPass ? (
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 border border-primary text-primary font-badge-pill text-badge-pill uppercase">
                  <Icon name="verified" className="text-[16px]" /> Prototype Pass Issued
                </div>
                <h2 className="font-headline-md text-pure-white uppercase">
                  Booking Confirmed (Prototype): {confirmedPass.passCode}
                </h2>
                <p className="text-sm text-on-surface-variant bg-surface-container-lowest p-4 rounded-xl border border-surface-border">
                  {confirmedPass.notice}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-telemetry-muted block text-xs uppercase">Chassis</span>
                    <span className="text-pure-white font-semibold">{selectedVehicle.name}</span>
                  </div>
                  <div>
                    <span className="text-telemetry-muted block text-xs uppercase">Location</span>
                    <span className="text-pure-white font-semibold">{locationName}</span>
                  </div>
                  <div>
                    <span className="text-telemetry-muted block text-xs uppercase">Slot</span>
                    <span className="text-primary font-semibold">{date} · {timeSlot}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/test-ride/pass"
                    className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest"
                  >
                    Open Digital Pass &amp; QR
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmedPass(null);
                      setStep(1);
                    }}
                    className="px-6 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase cursor-pointer"
                  >
                    Book Another Ride
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                {step === 1 && (
                  <div className="space-y-5">
                    <h2 className="font-headline-md text-pure-white uppercase">
                      1. Select Chassis &amp; Trim
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {VEHICLES.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => handleModelChange(v.id)}
                          className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                            modelId === v.id
                              ? 'border-primary bg-primary/10'
                              : 'border-surface-border bg-surface-container-lowest hover:border-outline'
                          }`}
                        >
                          <div className="font-headline-sm text-pure-white uppercase">{v.name}</div>
                          <div className="text-xs text-primary mt-1">{v.specs.range} · {v.specs.acceleration}</div>
                        </button>
                      ))}
                    </div>

                    <div>
                      <span className="font-label-data text-label-data uppercase text-telemetry-muted block mb-2">
                        Chassis Configuration
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {(VARIANTS[modelId] || []).map((vOpt) => (
                          <button
                            key={vOpt}
                            type="button"
                            onClick={() => setVariant(vOpt)}
                            className={`p-3 rounded-xl border text-left text-sm cursor-pointer ${
                              variant === vOpt
                                ? 'border-secondary bg-secondary-container/20 text-pure-white'
                                : 'border-surface-border bg-surface-container-lowest text-telemetry-muted'
                            }`}
                          >
                            {vOpt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
                      >
                        Continue to Location →
                      </button>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-5">
                    <h2 className="font-headline-md text-pure-white uppercase">
                      2. Choose Studio or Doorstep Drop-Off
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        {
                          id: 'studio',
                          title: 'Experience Studio Trial',
                          desc: 'Full 45-min track/urban loop + HyperDrive™ swap demo.',
                        },
                        {
                          id: 'doorstep',
                          title: 'Doorstep Concierge Drop-Off',
                          desc: 'Engineering specialist brings the chassis to your home/office.',
                        },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            const mode = m.id as 'studio' | 'doorstep';
                            setExperienceMode(mode);
                            if (mode === 'studio') setLocationName(EXPERIENCE_STUDIOS[0].name);
                            else setLocationName('');
                          }}
                          className={`p-4 rounded-xl border text-left cursor-pointer ${
                            experienceMode === m.id
                              ? 'border-primary bg-primary/10'
                              : 'border-surface-border bg-surface-container-lowest'
                          }`}
                        >
                          <div className="font-headline-sm text-pure-white">{m.title}</div>
                          <div className="text-xs text-telemetry-muted mt-1">{m.desc}</div>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="ride-city" className="font-label-data text-label-data uppercase text-telemetry-muted block mb-2">
                          City
                        </label>
                        <select
                          id="ride-city"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                        >
                          {['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune'].map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="ride-loc" className="font-label-data text-label-data uppercase text-telemetry-muted block mb-2">
                          {experienceMode === 'studio' ? 'Select Demo Studio' : 'Doorstep Street Address & PIN'}
                        </label>
                        {experienceMode === 'studio' ? (
                          <select
                            id="ride-loc"
                            value={locationName}
                            onChange={(e) => setLocationName(e.target.value)}
                            className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                          >
                            {EXPERIENCE_STUDIOS.map((s) => (
                              <option key={s.id} value={s.name}>
                                {s.name} ({s.city})
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id="ride-loc"
                            type="text"
                            value={locationName}
                            onChange={(e) => setLocationName(e.target.value)}
                            placeholder="e.g. 12th Main Indiranagar, 560038"
                            className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                          />
                        )}
                      </div>
                    </div>

                    <div className="flex justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="px-5 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase cursor-pointer"
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
                      >
                        Select Date &amp; Time →
                      </button>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-5">
                    <h2 className="font-headline-md text-pure-white uppercase">
                      3. Pick Preferred Date &amp; Telemetry Slot
                    </h2>
                    <div>
                      <label htmlFor="ride-date" className="font-label-data text-label-data uppercase text-telemetry-muted block mb-2">
                        Preferred Date
                      </label>
                      <input
                        id="ride-date"
                        type="date"
                        value={date}
                        min="2026-11-30"
                        onChange={(e) => setDate(e.target.value)}
                        className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                      />
                    </div>

                    <div>
                      <span className="font-label-data text-label-data uppercase text-telemetry-muted block mb-2">
                        Available Windows (45-min Trial)
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {TIME_SLOTS.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setTimeSlot(slot)}
                            className={`px-4 py-2 rounded-full border font-label-data text-label-data cursor-pointer ${
                              timeSlot === slot
                                ? 'border-primary bg-primary text-deep-black'
                                : 'border-surface-border bg-surface-container-lowest text-pure-white'
                            }`}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="px-5 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase cursor-pointer"
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(4)}
                        className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
                      >
                        Rider Verification →
                      </button>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-5">
                    <h2 className="font-headline-md text-pure-white uppercase">
                      4. Rider Identity &amp; Safety Consent
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="rider-name" className="font-label-data text-label-data uppercase text-telemetry-muted block mb-1.5">
                          Full Name
                        </label>
                        <input
                          id="rider-name"
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Aarav Mehta"
                          className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label htmlFor="rider-phone" className="font-label-data text-label-data uppercase text-telemetry-muted block mb-1.5">
                          Mobile Number (10 digits)
                        </label>
                        <input
                          id="rider-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="9876543210"
                          className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label htmlFor="rider-email" className="font-label-data text-label-data uppercase text-telemetry-muted block mb-1.5">
                          Email Address
                        </label>
                        <input
                          id="rider-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="rider@example.com"
                          className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label htmlFor="rider-dl" className="font-label-data text-label-data uppercase text-telemetry-muted block mb-1.5">
                          Driving Licence ID
                        </label>
                        <input
                          id="rider-dl"
                          type="text"
                          value={licenseNumber}
                          onChange={(e) => setLicenseNumber(e.target.value)}
                          placeholder="KA01-20220019482"
                          className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    <label className="flex items-start gap-3 cursor-pointer p-3 rounded-xl bg-surface-container-lowest border border-surface-border">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                        className="mt-1 accent-primary w-4 h-4"
                      />
                      <span className="text-xs text-on-surface-variant leading-relaxed">
                        I confirm I hold a valid two-wheeler driving licence, will wear provided
                        safety gear, and acknowledge this is a prototype scheduling submission
                        awaiting live dealership calendar integration.
                      </span>
                    </label>

                    {error && (
                      <div role="alert" className="p-3 rounded-xl bg-error-container/40 border border-error text-error text-sm">
                        {error}
                      </div>
                    )}

                    <div className="flex flex-wrap justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="px-5 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase cursor-pointer"
                      >
                        ← Back
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-space-xl py-3.5 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-brand-pink halo-pink cursor-pointer disabled:opacity-50"
                      >
                        {submitting ? 'Generating Pass...' : 'Confirm Prototype Test Ride'}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            )}
          </div>

          {/* Live Summary Card */}
          <aside className="lg:col-span-4 p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-4">
            <div className="h-44 rounded-xl overflow-hidden bg-surface-container-lowest">
              <StitchImage
                src={selectedVehicle.image}
                alt={selectedVehicle.alt}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="font-badge-pill text-[10px] text-primary uppercase">
                Selected Trial Unit
              </span>
              <h2 className="font-headline-md text-pure-white uppercase">{selectedVehicle.name}</h2>
              <p className="text-xs text-telemetry-muted mt-1">{variant}</p>
            </div>
            <div className="space-y-2 pt-3 border-t border-surface-border text-xs">
              <div className="flex justify-between">
                <span className="text-telemetry-muted uppercase">Mode</span>
                <span className="text-pure-white uppercase">{experienceMode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-telemetry-muted uppercase">Location</span>
                <span className="text-pure-white text-right max-w-[190px] truncate">{locationName || 'Pending'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-telemetry-muted uppercase">Slot</span>
                <span className="text-primary">{date} · {timeSlot}</span>
              </div>
            </div>
          </aside>
        </div>
      </Container>
    </div>
  );
}
