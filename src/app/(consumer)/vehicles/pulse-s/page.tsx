'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { VEHICLES } from '@/data/vehicles';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import { TelemetryMetric } from '@/components/ui/TelemetryMetric';
import { PrecisionAssembly } from '@/components/motion/PrecisionAssembly';

const pulseS = VEHICLES[0];

const TECH_SPEC_ROWS = [
  { label: 'Certified Range (IDC)', value: '165 km (Dynamic Mode ~135 km real-world)' },
  { label: '0–40 km/h Sprint', value: '2.9 seconds' },
  { label: 'True Top Velocity', value: '105 km/h (electronically governed)' },
  { label: 'Battery Architecture', value: '3.94 kWh Dual Removable HyperDrive™ (2 × 1.97 kWh)' },
  { label: 'Pack Weight', value: 'Final production specification to be confirmed' },
  { label: 'Peak Motor Output', value: '11.5 kW Mid-Drive PMSM / 148 Nm @ Rear Wheel' },
  { label: 'Home Dock Pro Charge', value: '0–80% in 65 minutes (15A domestic socket)' },
  { label: 'Removable Pack System', value: 'Dual removable HyperDrive™ packs · dock compatibility to be confirmed' },
  { label: 'Connected Core', value: 'HEROINE OS 4.0 — connected feature availability to be confirmed' },
  { label: 'Braking & Safety', value: 'Regenerative braking; final brake and safety specification to be confirmed' },
];

export default function PulseSDetailPage() {
  const [selectedColorId, setSelectedColorId] = useState(pulseS.colorways[0].id);
  const [activeMode, setActiveMode] = useState<'Eco' | 'Dynamic' | 'Ludicrous'>('Dynamic');

  const activeColor =
    pulseS.colorways.find((c) => c.id === selectedColorId) || pulseS.colorways[0];

  const modeTelemetry = {
    Eco: { range: '165 km', topSpeed: '65 km/h', accel: '4.1s', desc: 'Maximum energy harvesting & urban efficiency.' },
    Dynamic: { range: '135 km', topSpeed: '90 km/h', accel: '3.3s', desc: 'Balanced throttle map for daily metropolitan velocity.' },
    Ludicrous: { range: '105 km', topSpeed: '105 km/h', accel: '2.9s', desc: 'Full 11.5 kW peak discharge & razor-sharp regen.' },
  }[activeMode];

  return (
    <div className="flex flex-col w-full">
      {/* Hero */}
      <section className="relative py-space-2xl bg-deep-black border-b border-surface-border overflow-hidden">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-center">
            <div className="lg:col-span-6 flex flex-col gap-space-md">
              <span className="inline-flex w-max items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-primary font-badge-pill text-badge-pill uppercase tracking-widest">
                Flagship Supersport // MY 2025
              </span>
              <h1 className="font-display-hero text-[2.75rem] md:text-display-hero text-pure-white uppercase leading-none">
                HEROINE PULSE S
              </h1>
              <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
                Sculpted by wind. Forged in carbon. Dual swappable HyperDrive™ architecture with
                sub-3-second launch velocity.
              </p>
              <div className="flex flex-wrap items-center gap-space-md pt-2">
                <Link
                  href={`/reserve?model=pulse-s&color=${activeColor.id}`}
                  className="px-space-xl py-3.5 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-brand-pink halo-pink-lg"
                >
                  Reserve Pulse S — {pulseS.priceFormatted}
                </Link>
                <Link
                  href="/test-ride/book?model=pulse-s"
                  className="px-space-xl py-3.5 rounded-full border border-primary text-primary font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-primary hover:text-deep-black transition-all"
                >
                  Book Priority Test Ride
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-3xl bg-pure-white p-6 border border-surface-border flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeColor.image}
                  alt={`HEROINE Pulse S in ${activeColor.name}`}
                  width={818}
                  height={758}
                  loading="eager"
                  decoding="sync"
                  className="w-full max-w-[420px] h-auto object-contain"
                />
              </div>
            </div>
          </div>
          <div className="mt-space-xl rounded-2xl bg-pure-white p-4 border border-surface-border flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/specifications/scooter-specifications-strip.png"
              alt="Hydraulic Suspension, USB Charging, 5-6 HRS Charging Time, 100-150 KG Load Capacity, Available Colors"
              width={875}
              height={285}
              loading="lazy"
              className="w-full max-w-[640px] h-auto object-contain"
            />
          </div>
        </Container>

        <div className="relative z-10 bg-surface-dark/95 backdrop-blur-xl border-t border-surface-border py-space-md mt-space-xl">
          <Container className="grid grid-cols-2 md:grid-cols-4 gap-gutter">
            <TelemetryMetric value="2.9" unit="SEC" label="0-40 km/h" accent="secondary" />
            <TelemetryMetric value="165" unit="KM" label="Certified IDC Range" accent="primary" />
            <TelemetryMetric value="105" unit="KM/H" label="Top Velocity" />
            <TelemetryMetric value="3.94" unit="kWh" label="Dual HyperDrive™" />
          </Container>
        </div>
      </section>

      {/* Aerodynamic Narrative & Mode Simulator */}
      <section className="py-space-2xl bg-surface border-b border-surface-border">
        <Container className="grid grid-cols-1 lg:grid-cols-12 gap-space-2xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-space-md">
            <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
              Aerodynamics &amp; Drive Mapping
            </span>
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
              Sculpted by wind. Forged in carbon.
            </h2>
            <p className="text-telemetry-muted font-body-md">
              Switch between mode profiles to preview indicative range and speed targets for
              each Pulse S drive mode.
            </p>

            {/* Drive Mode Segmented Switcher */}
            <div className="inline-flex p-1.5 rounded-full bg-deep-black border border-surface-border w-max mt-2">
              {(['Eco', 'Dynamic', 'Ludicrous'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setActiveMode(mode)}
                  className={`px-5 py-2 rounded-full font-badge-pill text-badge-pill uppercase transition-all cursor-pointer ${
                    activeMode === mode
                      ? mode === 'Ludicrous'
                        ? 'bg-secondary-container text-pure-white'
                        : 'bg-primary text-deep-black'
                      : 'text-telemetry-muted hover:text-pure-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border grid grid-cols-3 gap-4 mt-2">
              <div>
                <span className="font-label-data text-[10px] uppercase text-telemetry-muted block">
                  Est. Range
                </span>
                <span className="font-headline-md text-primary">{modeTelemetry.range}</span>
              </div>
              <div>
                <span className="font-label-data text-[10px] uppercase text-telemetry-muted block">
                  Top Speed
                </span>
                <span className="font-headline-md text-pure-white">{modeTelemetry.topSpeed}</span>
              </div>
              <div>
                <span className="font-label-data text-[10px] uppercase text-telemetry-muted block">
                  0-40 km/h
                </span>
                <span className="font-headline-md text-secondary">{modeTelemetry.accel}</span>
              </div>
              <p className="col-span-3 text-xs text-on-surface-variant border-t border-surface-border pt-3">
                {modeTelemetry.desc}
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-surface-border bg-surface-dark">
            <StitchImage
              src="/images/bespoke/asset_pulse_s_pavilion.png"
              alt="HEROINE Pulse S in concrete gallery pavilion"
              className="w-full h-auto object-cover"
            />
          </div>
        </Container>
      </section>

      {/* Conceptual Colour Visualisations */}
      <section className="py-space-2xl bg-deep-black border-b border-surface-border">
        <Container>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-space-xl">
            <div>
              <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                CMF Studio // Interactive Preview
              </span>
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
                Conceptual Colour Visualisations
              </h2>
            </div>
            <div className="flex flex-wrap gap-3">
              {pulseS.colorways.map((cw) => (
                <button
                  key={cw.id}
                  type="button"
                  onClick={() => setSelectedColorId(cw.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full border font-label-data text-label-data uppercase cursor-pointer transition-all ${
                    cw.id === activeColor.id
                      ? 'border-primary bg-primary/15 text-pure-white'
                      : 'border-surface-border bg-surface-dark text-telemetry-muted hover:text-pure-white'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/40"
                    style={{ backgroundColor: cw.hex }}
                  />
                  <span>{cw.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-surface-border bg-surface-dark aspect-[16/9] max-h-[540px]">
            <StitchImage
              src={activeColor.image || pulseS.image}
              alt={`HEROINE Pulse S in ${activeColor.name}`}
              className="w-full h-full object-cover transition-all duration-500"
            />
            <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:min-w-[320px] p-4 rounded-xl bg-surface-dark/90 backdrop-blur-md border border-surface-border flex items-center justify-between gap-4">
              <div>
                <span className="font-badge-pill text-[10px] text-primary uppercase block">
                  Active Finish
                </span>
                <span className="font-headline-sm text-pure-white">{activeColor.name}</span>
              </div>
              <Link
                href={`/reserve?model=pulse-s&color=${activeColor.id}`}
                className="px-4 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
              >
                Select
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* HyperDrive Dual-Bay Architecture */}
      <section id="hyperdrive" className="py-space-2xl bg-surface border-b border-surface-border">
        <Container className="grid grid-cols-1 lg:grid-cols-12 gap-space-2xl items-center">
          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-surface-border">
            <StitchImage
              src="/images/bespoke/asset_battery_cutaway.png"
              alt="HyperDrive Dual-Bay Modular Battery Architecture"
              className="w-full h-auto object-cover"
            />
          </div>
          <div className="lg:col-span-6 flex flex-col gap-space-md">
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              Modular Energy Core
            </span>
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
              HyperDrive™ Dual-Bay Architecture
            </h2>
            <p className="text-telemetry-muted font-body-md">
              Two removable 60V 30Ah cast-aluminum battery modules unlock from the floorboard.
              Charge indoors with the compatible home dock (published 0–80% in about 65 minutes)
              or explore verified public charging through the Odisha discovery portal.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/charging"
                className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest"
              >
                Explore Charging Ecosystem
              </Link>
              <Link
                href="/accessories"
                className="px-6 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:border-primary"
              >
                View Modular Accessories
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Precision Assembly Architecture */}
      <section className="py-space-xl bg-deep-black border-b border-surface-border">
        <Container>
          <PrecisionAssembly
            title="HEROINE Pulse S Chassis & Powertrain Stack"
            layers={[
              {
                id: 'monocoque',
                code: 'LYR-01',
                title: 'Aerospace Carbon Monocoque',
                spec: 'Torsional +42%',
                description: 'Die-cast alloy subframe with balanced 48:52 center of mass.',
              },
              {
                id: 'cells',
                code: 'LYR-02',
                title: 'Dual HyperDrive™ Cells',
                spec: '3.94 kWh · 165 km',
                description: 'Two hot-swappable 60V 30Ah modules with IP67 thermal encapsulation.',
              },
              {
                id: 'drive',
                code: 'LYR-03',
                title: '11.5 kW Mid-Drive PMSM',
                spec: '105 km/h · 2.9s',
                description: '148 Nm rear-wheel torque with regenerative eco-brake recovery.',
              },
            ]}
          />
        </Container>
      </section>

      {/* Technical Specifications Table */}
      <section className="py-space-2xl bg-deep-black">
        <Container className="max-w-5xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-space-xl">
            <div>
              <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                Homologated Sheet
              </span>
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
                Technical Specifications
              </h2>
            </div>
            <Link
              href="/vehicles/compare"
              className="inline-flex items-center gap-1 font-label-data text-label-data uppercase text-brand-pink hover:underline"
            >
              <span>Compare Against Apex GT &amp; Veloce</span>
              <Icon name="arrow_forward" className="text-[16px]" />
            </Link>
          </div>

          <div className="rounded-2xl bg-surface-dark border border-surface-border divide-y divide-surface-border overflow-hidden">
            {TECH_SPEC_ROWS.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-space-md hover:bg-surface-container/40 transition-colors"
              >
                <div className="sm:col-span-5 font-label-data text-label-data uppercase text-telemetry-muted">
                  {row.label}
                </div>
                <div className="sm:col-span-7 font-body-md text-pure-white">{row.value}</div>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}
