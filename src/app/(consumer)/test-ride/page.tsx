import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { VEHICLES } from '@/data/vehicles';
import { EXPERIENCE_STUDIOS } from '@/data/ecosystem';
import { Container } from '@/components/ui/Container';
import { StitchImage } from '@/components/ui/StitchImage';

export const metadata: Metadata = {
  title: 'Test Ride Experience & Fleet Discovery',
  description:
    'Feel It Before You Choose It. Experience the 45-minute HEROINE Sensory Audit at an Experience Studio or via Doorstep Concierge.',
};

export default function TestRidePage() {
  return (
    <div className="flex flex-col w-full bg-deep-black">
      {/* Hero */}
      <section className="relative min-h-[75vh] flex items-end overflow-hidden border-b border-surface-border">
        <StitchImage
          src="/images/stitch/21-futuristic-performance-electric-tour-44ab40bc.jpg"
          alt="HEROINE-EV Test Ride Experience Fleet"
          priority
          className="absolute inset-0 w-full h-full object-cover brightness-[0.7]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/50 to-transparent" />
        <Container className="relative z-10 py-space-2xl">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-container/30 border border-secondary/40 text-secondary font-badge-pill text-badge-pill uppercase tracking-widest mb-4">
              45-Minute Dynamic Trial
            </span>
            <h1 className="font-display-hero text-[2.5rem] md:text-display-hero text-pure-white uppercase leading-[1.05]">
              Feel It Before You Choose It.
            </h1>
            <p className="font-body-lg text-on-surface-variant mt-4">
              Test sub-3-second launch torque, single-handed HyperDrive™ pack swaps, and Synapse OS
              4.0 navigation on open tarmac or at your doorstep.
            </p>
            <div className="flex flex-wrap gap-4 mt-6">
              <Link
                href="/test-ride/book"
                className="px-space-xl py-3.5 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-brand-pink halo-pink"
              >
                Book Priority Slot
              </Link>
              <Link
                href="/test-ride/pass"
                className="px-space-xl py-3.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:border-primary"
              >
                Manage Existing Pass
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Reserve Your Trial Chassis */}
      <section className="py-space-2xl bg-surface border-b border-surface-border">
        <Container>
          <div className="mb-space-xl">
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              Active Trial Lineup
            </span>
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
              Reserve Your Trial Chassis
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            {VEHICLES.map((v) => (
              <div
                key={v.id}
                className="rounded-2xl bg-surface-dark border border-surface-border overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-52 bg-pure-white p-3 flex items-center justify-center overflow-hidden">
                    <StitchImage src={v.image} alt={v.alt} className="max-h-44 w-auto object-contain" />
                  </div>
                  <div className="p-space-lg">
                    <span className="font-badge-pill text-[10px] text-primary uppercase">
                      {v.badge}
                    </span>
                    <h3 className="font-headline-md text-pure-white uppercase mt-1">{v.name}</h3>
                    <p className="text-sm text-telemetry-muted mt-2">{v.description}</p>
                    <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-surface-border text-center">
                      <div>
                        <span className="font-headline-sm text-pure-white block">{v.specs.acceleration}</span>
                        <span className="text-[10px] font-label-data text-telemetry-muted uppercase">0-40</span>
                      </div>
                      <div>
                        <span className="font-headline-sm text-primary block">{v.specs.range}</span>
                        <span className="text-[10px] font-label-data text-telemetry-muted uppercase">Range</span>
                      </div>
                      <div>
                        <span className="font-headline-sm text-pure-white block">{v.specs.topSpeed}</span>
                        <span className="text-[10px] font-label-data text-telemetry-muted uppercase">Top</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="p-space-lg pt-0">
                  <Link
                    href={`/test-ride/book?model=${v.id}`}
                    className="block w-full py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest text-center hover:bg-primary-fixed"
                  >
                    Select {v.name} for Trial
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* The HEROINE Sensory Audit & Four Steps */}
      <section className="py-space-2xl bg-deep-black border-b border-surface-border">
        <Container className="grid grid-cols-1 lg:grid-cols-12 gap-space-2xl items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
              Guided Engineering Walkthrough
            </span>
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
              The HEROINE Sensory Audit
            </h2>
            <p className="text-telemetry-muted font-body-md">
              Every trial includes an unhurried 45-minute dynamic route, HyperDrive™ battery
              docking demonstration, and Synapse OS cockpit pairing with an onboard product
              specialist.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { step: '01', title: 'Select Chassis', desc: 'Choose Pulse S, Apex GT, or Veloce Urban.' },
                { step: '02', title: 'Studio or Doorstep', desc: 'Pick an Experience Studio or concierge drop-off.' },
                { step: '03', title: 'Verify Licence', desc: 'Confirm driving credentials and preferred time.' },
                { step: '04', title: 'Digital Pass', desc: 'Receive instant QR boarding pass (#HRN).' },
              ].map((s) => (
                <div key={s.step} className="p-4 rounded-xl bg-surface-dark border border-surface-border">
                  <span className="font-mono text-xs text-primary">{`${s.step} //`}</span>
                  <h3 className="font-headline-sm text-pure-white mt-1">{s.title}</h3>
                  <p className="text-xs text-telemetry-muted mt-1">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-surface-border bg-surface-dark">
            <StitchImage
              src="/images/stitch/22-ultra-sleek-aerodynamic-urban-commut-d48bc191.jpg"
              alt="HEROINE urban night sensory ride"
              className="w-full h-auto object-cover"
            />
          </div>
        </Container>
      </section>

      {/* Authorized Studios Preview */}
      <section className="py-space-2xl bg-surface">
        <Container>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-space-xl">
            <div>
              <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                Demo Studio Network
              </span>
              <h2 className="font-headline-md text-pure-white uppercase mt-1">
                Find an Authorized Experience Studio Near You
              </h2>
            </div>
            <Link href="/dealers" className="text-sm font-label-data uppercase text-primary hover:underline">
              Open Full Studio Map →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            {EXPERIENCE_STUDIOS.slice(0, 3).map((studio) => (
              <div
                key={studio.id}
                className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="font-badge-pill text-[10px] text-primary uppercase">
                    {studio.city} · {studio.fastSwapBays} Swap Bays
                  </span>
                  <h3 className="font-headline-sm text-pure-white mt-1">{studio.name}</h3>
                  <p className="text-xs text-telemetry-muted mt-2">{studio.address}</p>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/test-ride/book?studio=${studio.slug}`}
                    className="flex-1 py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase text-center"
                  >
                    Book Here
                  </Link>
                  <Link
                    href={studio.isFlagship ? '/dealers/indiranagar' : '/dealers'}
                    className="px-4 py-2.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary"
                  >
                    Profile
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}
