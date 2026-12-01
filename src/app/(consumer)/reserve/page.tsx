'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { VEHICLES } from '@/data/vehicles';
import { Container } from '@/components/ui/Container';
import { StitchImage } from '@/components/ui/StitchImage';
import { reservationSchema } from '@/lib/validation';

export default function ReservePage() {
  const [modelId, setModelId] = useState(VEHICLES[0].id);
  const selectedModel = VEHICLES.find((v) => v.id === modelId) || VEHICLES[0];
  const [colorwayId, setColorwayId] = useState(selectedModel.colorways[0].id);
  const [city, setCity] = useState('Bengaluru');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [reservationId, setReservationId] = useState<string | null>(null);

  const activeColor =
    selectedModel.colorways.find((c) => c.id === colorwayId) || selectedModel.colorways[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || reservationId) return;
    setError('');

    const payload = {
      modelId,
      colorwayId: activeColor.id,
      city,
      fullName,
      email,
      phone,
      consent,
    };

    const check = reservationSchema.safeParse(payload);
    if (!check.success) {
      setError(check.error.issues[0]?.message || 'Complete configuration details.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Reservation failed.');
        return;
      }
      setReservationId(data.reservationId);
    } catch {
      setError('Network error saving reservation.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container>
        <div className="mb-space-xl">
          <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
            Chassis Allocation // Prototype Configuration
          </span>
          <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase mt-1">
            Configure &amp; Reserve
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-2xl overflow-hidden border border-surface-border bg-surface-dark h-80">
              <StitchImage
                src={activeColor.image || selectedModel.image}
                alt={`${selectedModel.name} in ${activeColor.name}`}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-4">
              <div>
                <span className="font-label-data text-xs uppercase text-telemetry-muted block mb-2">
                  Select Model
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {VEHICLES.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setModelId(v.id);
                        setColorwayId(v.colorways[0].id);
                      }}
                      className={`p-3 rounded-xl border text-left cursor-pointer ${
                        modelId === v.id
                          ? 'border-primary bg-primary/10 text-pure-white'
                          : 'border-surface-border text-telemetry-muted'
                      }`}
                    >
                      <div className="font-headline-sm text-xs uppercase">{v.name}</div>
                      <div className="text-xs text-primary mt-0.5">{v.priceFormatted}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="font-label-data text-xs uppercase text-telemetry-muted block mb-2">
                  Finish: <span className="text-pure-white">{activeColor.name}</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedModel.colorways.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColorwayId(c.id)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs cursor-pointer ${
                        c.id === activeColor.id
                          ? 'border-primary bg-primary/10 text-pure-white'
                          : 'border-surface-border text-telemetry-muted'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/30"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 p-space-xl rounded-2xl bg-surface-dark border border-surface-border">
            {reservationId ? (
              <div className="space-y-4">
                <span className="px-3 py-1 rounded-full bg-primary/20 text-primary font-badge-pill text-badge-pill uppercase">
                  Prototype Reservation Held: {reservationId}
                </span>
                <h2 className="font-headline-md text-pure-white uppercase">
                  {selectedModel.name} — {activeColor.name}
                </h2>
                <p className="text-sm text-on-surface-variant">
                  Configuration saved in prototype mode. Payment gateway, RTO registration, and VIN
                  allocation require production backend integration.
                </p>
                <div className="flex gap-3 pt-2">
                  <Link
                    href="/account/garage"
                    className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
                  >
                    View in Digital Garage
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <h2 className="font-headline-md text-pure-white uppercase">
                  Delivery &amp; Allocation Details
                </h2>
                <select
                  aria-label="Delivery City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                >
                  {['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune'].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <input
                  aria-label="Full Name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    aria-label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                  />
                  <input
                    aria-label="Mobile Number"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit Mobile Number"
                    className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                  />
                </div>
                <label className="flex items-start gap-3 cursor-pointer p-3 rounded-xl bg-surface-container-lowest border border-surface-border">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 accent-primary"
                  />
                  <span className="text-xs text-on-surface-variant">
                    I acknowledge this is a prototype reservation builder with no live payment
                    processing.
                  </span>
                </label>

                {error && (
                  <div role="alert" className="p-3 rounded-xl bg-error-container/40 border border-error text-error text-sm">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-brand-pink halo-pink cursor-pointer"
                >
                  {submitting
                    ? 'Holding Prototype Allocation...'
                    : `Reserve ${selectedModel.name} (${selectedModel.priceFormatted})`}
                </button>
              </form>
            )}
          </div>
        </div>
      </Container>
    </div>
  );
}
