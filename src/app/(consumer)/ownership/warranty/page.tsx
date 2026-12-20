'use client';

import React, { useState } from 'react';
import { Container } from '@/components/ui/Container';
import { StitchImage } from '@/components/ui/StitchImage';
import { warrantyClaimSchema } from '@/lib/validation';

const STAGES = ['Draft', 'Submitted (Prototype)', 'Under Review', 'Approved', 'Resolved'];

export default function WarrantyPortalPage() {
  const [vin, setVin] = useState('');
  const [category, setCategory] = useState('HyperDrive™ Battery Pack');
  const [odometerKm, setOdometerKm] = useState('4200');
  const [contactEmail, setContactEmail] = useState('');
  const [issueSummary, setIssueSummary] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [activeStage, setActiveStage] = useState(0);
  const [claimId, setClaimId] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const payload = { vin, category, odometerKm, contactEmail, issueSummary };
    const check = warrantyClaimSchema.safeParse(payload);
    if (!check.success) {
      setError(check.error.issues[0]?.message || 'Check claim details.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/warranty-claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Submission failed.');
        return;
      }
      setClaimId(data.claimId);
      setActiveStage(1);
    } catch {
      setError('Network error submitting claim.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-center mb-space-2xl">
          <div className="lg:col-span-7 space-y-3">
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              Warranty Coverage &amp; Claims · Terms To Be Confirmed
            </span>
            <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase">
              Confidence Comes With Care.
            </h1>
            <p className="text-telemetry-muted">
              Transparent diagnostic claim tracking for HyperDrive™ packs, mid-drive powertrain, and
              HEROINE OS hardware. Final commercial warranty schedules are confirmed upon vehicle
              delivery. Prototype claim receipts are recorded as submitted requests, not approved
              warranty decisions.
            </p>
          </div>
          <div className="lg:col-span-5 h-52 rounded-2xl overflow-hidden border border-surface-border">
            <StitchImage
              src="/images/stitch/41-close-up-of-a-futuristic-electric-ve-954e6f1d.jpg"
              alt="HEROINE Warranty Diagnostic Bay"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Warranty Categories */}
        <h2 className="font-headline-md text-pure-white uppercase mb-space-md">
          Warranty Categories (Configurable Terms)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter mb-space-2xl">
          {[
            {
              title: 'HyperDrive™ Battery Cells',
              target: 'Target: 5-Year / 60,000 km',
              desc: 'Cell retention & Neural BMS protection (final warranty deed confirmed at purchase).',
            },
            {
              title: 'Mid-Drive Motor & Inverter',
              target: 'Target: 3-Year / 40,000 km',
              desc: 'Covers stator windings, inverter IGBT stage, and sealed drive transmission.',
            },
            {
              title: 'Chassis & Connected Core',
              target: 'Terms to be confirmed',
              desc: 'Proposed coverage for the chassis and connected cockpit hardware; connected telemetry features are on the roadmap and terms are to be confirmed.',
            },
          ].map((cat) => (
            <div key={cat.title} className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border">
              <span className="font-badge-pill text-[10px] text-secondary uppercase">{cat.target}</span>
              <h3 className="font-headline-sm text-pure-white mt-2">{cat.title}</h3>
              <p className="text-xs text-telemetry-muted mt-2">{cat.desc}</p>
            </div>
          ))}
        </div>

        {/* Interactive Claim Form + Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
          <div className="lg:col-span-7 p-space-xl rounded-2xl bg-surface-dark border border-surface-border">
            <h2 className="font-headline-md text-pure-white uppercase mb-4">
              Submit Diagnostic Claim (Prototype)
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  aria-label="Chassis VIN"
                  type="text"
                  value={vin}
                  onChange={(e) => setVin(e.target.value)}
                  placeholder="Chassis VIN (e.g. HRN-EV-2025-00942)"
                  className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                />
                <select
                  aria-label="Warranty Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                >
                  <option>HyperDrive™ Battery Pack</option>
                  <option>Mid-Drive Motor &amp; Inverter</option>
                  <option>HEROINE OS Cockpit &amp; Sensors</option>
                  <option>Chassis &amp; Suspension</option>
                </select>
                <input
                  aria-label="Odometer km"
                  type="number"
                  value={odometerKm}
                  onChange={(e) => setOdometerKm(e.target.value)}
                  placeholder="Odometer (km)"
                  className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                />
                <input
                  aria-label="Owner Email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Owner Email"
                  className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                />
              </div>
              <textarea
                aria-label="Diagnostic issue description"
                rows={3}
                value={issueSummary}
                onChange={(e) => setIssueSummary(e.target.value)}
                placeholder="Describe symptom or telemetry warning code..."
                className="w-full bg-surface-container-lowest border border-surface-border rounded-2xl px-4 py-3 text-pure-white outline-none focus:border-primary"
              />

              {error && (
                <div role="alert" className="p-3 rounded-xl bg-error-container/40 border border-error text-error text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
              >
                {submitting ? 'Logging Claim...' : 'Submit Prototype Claim'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-4">
            <h2 className="font-headline-md text-pure-white uppercase">
              Claim Status Timeline
            </h2>
            {claimId && (
              <div className="p-3 rounded-xl bg-primary/15 border border-primary text-primary text-xs font-mono">
                Active Prototype Claim: {claimId}
              </div>
            )}
            <div className="space-y-3">
              {STAGES.map((stage, idx) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setActiveStage(idx)}
                  className={`w-full p-3 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                    idx <= activeStage
                      ? 'border-primary bg-primary/10 text-pure-white'
                      : 'border-surface-border bg-surface-container-lowest text-telemetry-muted'
                  }`}
                >
                  <span className="font-label-data text-xs uppercase">{stage}</span>
                  <span className="font-mono text-xs">{idx <= activeStage ? 'ACTIVE' : 'PENDING'}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
