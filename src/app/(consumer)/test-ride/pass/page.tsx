'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';

interface StoredPass {
  passCode: string;
  modelId: string;
  variant: string;
  locationName: string;
  date: string;
  timeSlot: string;
  fullName: string;
  status: string;
}

const DEFAULT_PASS: StoredPass = {
  passCode: 'APX-GT-772',
  modelId: 'pulse-s',
  variant: 'HEROINE Pulse S // Flagship Supersport',
  locationName: 'HEROINE Studio Indiranagar (Demo Studio)',
  date: '2026-12-05',
  timeSlot: '11:00 AM',
  fullName: 'Aarav Mehta (Demo Rider)',
  status: 'PROTOTYPE_CONFIRMED',
};

export default function TestRidePassPage() {
  const [pass, setPass] = useState<StoredPass>(() => {
    if (typeof window === 'undefined') return DEFAULT_PASS;
    try {
      const saved = localStorage.getItem('heroine_latest_test_ride');
      if (saved) return JSON.parse(saved) as StoredPass;
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PASS;
  });
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [newSlot, setNewSlot] = useState(pass.timeSlot);
  const [statusNote, setStatusNote] = useState('');

  const handleReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = { ...pass, timeSlot: newSlot, status: 'RESCHEDULED (PROTOTYPE)' };
    setPass(updated);
    localStorage.setItem('heroine_latest_test_ride', JSON.stringify(updated));
    setRescheduleOpen(false);
    setStatusNote(`Slot updated to ${newSlot} locally.`);
  };

  const handleCancel = () => {
    const updated = { ...pass, status: 'CANCELLED (PROTOTYPE)' };
    setPass(updated);
    localStorage.setItem('heroine_latest_test_ride', JSON.stringify(updated));
    setStatusNote('Prototype trial pass marked cancelled.');
  };

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container className="max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-space-xl">
          <div>
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              Digital Boarding Pass // #{pass.passCode}
            </span>
            <h1 className="font-headline-lg text-headline-lg-mobile md:text-display-hero text-pure-white uppercase mt-1">
              45-Minute Dynamic Trial
            </h1>
          </div>
          <Link
            href="/test-ride/book"
            className="px-5 py-2.5 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase"
          >
            New Booking
          </Link>
        </div>

        {statusNote && (
          <div role="status" className="mb-6 p-4 rounded-xl bg-primary/15 border border-primary text-primary text-sm">
            {statusNote}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
          <div className="lg:col-span-8 p-space-lg lg:p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-surface-border">
              <div>
                <h2 className="font-headline-md text-pure-white uppercase">
                  HEROINE Pulse S // Flagship Supersport
                </h2>
                <p className="text-xs text-telemetry-muted mt-1">{pass.variant}</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-primary font-badge-pill text-badge-pill uppercase">
                {pass.status}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-surface-container-lowest border border-surface-border">
                <span className="text-xs font-label-data uppercase text-telemetry-muted block">
                  Rider
                </span>
                <span className="font-headline-sm text-pure-white">{pass.fullName}</span>
              </div>
              <div className="p-4 rounded-xl bg-surface-container-lowest border border-surface-border">
                <span className="text-xs font-label-data uppercase text-telemetry-muted block">
                  Assigned Window
                </span>
                <span className="font-headline-sm text-primary">
                  {pass.date} · {pass.timeSlot}
                </span>
              </div>
              <div className="sm:col-span-2 p-4 rounded-xl bg-surface-container-lowest border border-surface-border">
                <span className="text-xs font-label-data uppercase text-telemetry-muted block">
                  Dispatch Studio
                </span>
                <span className="font-headline-sm text-pure-white">{pass.locationName}</span>
              </div>
            </div>

            <div>
              <h3 className="font-headline-sm text-pure-white uppercase mb-3">
                Mandatory Ride Requirements
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-on-surface-variant">
                {[
                  'Original valid Two-Wheeler Driving Licence',
                  'Closed-toe footwear (sneakers or riding boots)',
                  'Arrive 10 minutes prior for cockpit telemetry sync',
                  'ISI / ECE helmet provided at Studio if needed',
                ].map((req) => (
                  <li key={req} className="flex items-center gap-2 p-3 rounded-lg bg-surface-container-lowest border border-surface-border">
                    <Icon name="check_circle" className="text-primary text-[16px] shrink-0" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleOpen((v) => !v)}
                className="px-5 py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
              >
                Reschedule Time Slot
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="px-5 py-2.5 rounded-full border border-error/50 text-error font-badge-pill text-badge-pill uppercase cursor-pointer hover:bg-error-container/30"
              >
                Cancel Trial
              </button>
            </div>

            {rescheduleOpen && (
              <form onSubmit={handleReschedule} className="p-4 rounded-xl bg-surface-container-lowest border border-primary/40 flex flex-wrap items-center gap-3">
                <select
                  aria-label="New time slot"
                  value={newSlot}
                  onChange={(e) => setNewSlot(e.target.value)}
                  className="bg-surface-dark border border-surface-border rounded-full px-4 py-2 text-sm text-pure-white"
                >
                  {['09:30 AM', '11:00 AM', '01:30 PM', '03:30 PM', '05:30 PM'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button type="submit" className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer">
                  Save Slot
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-4 p-space-lg rounded-2xl bg-surface-dark border border-primary/30 flex flex-col items-center text-center gap-4">
            <div className="w-full h-40 rounded-xl overflow-hidden border border-surface-border">
              <StitchImage
                src="/images/stitch/30-a-futuristic-high-tech-cutaway-of-an-f651c0ee.jpg"
                alt="HyperDrive hardware preview"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 rounded-2xl bg-pure-white text-deep-black w-44 h-44 flex flex-col items-center justify-center">
              <Icon name="qr_code_2" className="text-[110px]" />
              <span className="font-mono text-[10px] font-bold">#{pass.passCode}</span>
            </div>
            <p className="text-xs text-telemetry-muted">
              Present this prototype pass token at the Indiranagar Experience Hub concierge desk.
            </p>
          </div>
        </div>
      </Container>
    </div>
  );
}
