'use client';

import React, { useState } from 'react';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { roadsideSchema } from '@/lib/validation';

const INCIDENTS = [
  { id: 'battery', label: 'Depleted Battery / Mobile Swap', icon: 'battery_alert' },
  { id: 'tyre', label: 'Puncture / Tyre Immobilization', icon: 'tire_repair' },
  { id: 'fault', label: 'High-Voltage / System Fault', icon: 'warning' },
  { id: 'tow', label: 'Accident Recovery / Flatbed Tow', icon: 'local_shipping' },
];

export default function RoadsideAssistancePage() {
  const [incidentType, setIncidentType] = useState(INCIDENTS[0].label);
  const [vinOrReg, setVinOrReg] = useState('');
  const [locationText, setLocationText] = useState('');
  const [phone, setPhone] = useState('');
  const [isSafeLocation, setIsSafeLocation] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [dispatch, setDispatch] = useState<{ dispatchId: string; notice: string } | null>(null);

  const captureGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationText('GPS unavailable — enter nearest landmark');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationText(`${pos.coords.latitude.toFixed(5)}° N, ${pos.coords.longitude.toFixed(5)}° E`);
      },
      () => {
        setError('Location permission denied. Please enter your street or landmark manually.');
      }
    );
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const payload = { incidentType, vinOrReg, locationText, phone, isSafeLocation };
    const check = roadsideSchema.safeParse(payload);
    if (!check.success) {
      setError(check.error.issues[0]?.message || 'Complete emergency triage fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/roadside', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Dispatch submission failed.');
        return;
      }
      setDispatch({ dispatchId: data.dispatchId, notice: data.notice });
    } catch {
      setError('Network error submitting SOS request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container className="max-w-5xl">
        <div className="p-space-lg rounded-2xl bg-secondary-container/20 border border-brand-pink mb-space-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
              High-Priority Emergency UX · Prototype Triage
            </span>
            <h1 className="font-headline-lg text-headline-lg-mobile md:text-display-hero text-pure-white uppercase mt-1">
              Help When You Need It.
            </h1>
          </div>
          <a
            href="tel:+918000000999"
            className="min-h-[64px] px-6 py-4 rounded-full bg-brand-pink text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest flex items-center justify-center gap-2 shrink-0"
          >
            <Icon name="call" className="text-[20px]" />
            <span>Odisha Assistance Desk — Coverage Confirmed After Triage</span>
          </a>
        </div>

        <div className="p-space-lg lg:p-space-xl rounded-2xl bg-surface-dark border border-surface-border">
          {dispatch ? (
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 text-primary font-badge-pill text-badge-pill uppercase">
                Triage Logged: {dispatch.dispatchId}
              </span>
              <h2 className="font-headline-md text-pure-white uppercase">
                Prototype SOS Request Recorded
              </h2>
              <p className="text-sm text-on-surface-variant">{dispatch.notice}</p>
              <button
                type="button"
                onClick={() => setDispatch(null)}
                className="min-h-[48px] px-6 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
              >
                New Triage Request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              <div>
                <h2 className="font-headline-md text-pure-white uppercase mb-3">
                  1. Select Assistance Type
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {INCIDENTS.map((inc) => (
                    <button
                      key={inc.id}
                      type="button"
                      onClick={() => setIncidentType(inc.label)}
                      className={`min-h-[72px] px-5 py-4 rounded-2xl border-2 text-left flex items-center gap-3 cursor-pointer transition-all ${
                        incidentType === inc.label
                          ? 'border-brand-pink bg-secondary-container/25 text-pure-white'
                          : 'border-white/30 bg-surface-container-lowest text-on-surface-variant hover:border-pure-white'
                      }`}
                    >
                      <Icon name={inc.icon} className="text-[24px] text-secondary shrink-0" />
                      <span className="font-headline-sm text-sm uppercase">{inc.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sos-vin" className="font-label-data text-xs uppercase text-telemetry-muted block mb-1.5">
                    Registration / VIN
                  </label>
                  <input
                    id="sos-vin"
                    type="text"
                    value={vinOrReg}
                    onChange={(e) => setVinOrReg(e.target.value)}
                    placeholder="OD 02 AB 1234"
                    className="w-full min-h-[48px] bg-surface-container-lowest border border-surface-border rounded-full px-4 text-pure-white outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label htmlFor="sos-phone" className="font-label-data text-xs uppercase text-telemetry-muted block mb-1.5">
                    Callback Mobile Number
                  </label>
                  <input
                    id="sos-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full min-h-[48px] bg-surface-container-lowest border border-surface-border rounded-full px-4 text-pure-white outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sos-loc" className="font-label-data text-xs uppercase text-telemetry-muted block mb-1.5">
                  Exact Location / Landmark / GPS
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    id="sos-loc"
                    type="text"
                    value={locationText}
                    onChange={(e) => setLocationText(e.target.value)}
                    placeholder="Odisha city / area, landmark, and vehicle location"
                    className="flex-1 min-h-[48px] bg-surface-container-lowest border border-surface-border rounded-full px-4 text-pure-white outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={captureGps}
                    className="min-h-[48px] px-5 rounded-full border border-primary text-primary font-badge-pill text-badge-pill uppercase inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Icon name="my_location" className="text-[18px]" />
                    <span>Use Device GPS</span>
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSafeLocation}
                  onChange={(e) => setIsSafeLocation(e.target.checked)}
                  className="w-5 h-5 accent-primary"
                />
                <span className="text-sm text-pure-white">
                  I am parked safely off active high-speed traffic lanes.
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
                className="w-full sm:w-auto min-h-[60px] px-8 rounded-full bg-brand-pink text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest cursor-pointer halo-pink-lg"
              >
                {submitting ? 'Dispatching Triage...' : 'Request Emergency Support (Prototype)'}
              </button>
            </form>
          )}
        </div>
      </Container>
    </div>
  );
}
