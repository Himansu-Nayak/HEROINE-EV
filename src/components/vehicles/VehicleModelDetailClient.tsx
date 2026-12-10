'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { VehicleModel } from '@/types';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import { TelemetryMetric } from '@/components/ui/TelemetryMetric';
import { Reveal } from '@/components/ui/MotionPrimitives';
import { PrecisionAssembly } from '@/components/motion/PrecisionAssembly';

export interface ModelModeTelemetry {
  name: string;
  range: string;
  topSpeed: string;
  accel: string;
  desc: string;
}

export interface ModelFaqItem {
  q: string;
  a: string;
}

interface VehicleModelDetailClientProps {
  vehicle: VehicleModel;
  eyebrow: string;
  heroSubtitle: string;
  philosophyTitle: string;
  philosophyBody: string;
  modes: ModelModeTelemetry[];
  techSpecs: Array<{ label: string; value: string }>;
  faqs: ModelFaqItem[];
}

export function VehicleModelDetailClient({
  vehicle,
  eyebrow,
  heroSubtitle,
  philosophyTitle,
  philosophyBody,
  modes,
  techSpecs,
  faqs,
}: VehicleModelDetailClientProps) {
  const [selectedColorId, setSelectedColorId] = useState(vehicle.colorways[0].id);
  const [activeModeName, setActiveModeName] = useState(modes[0].name);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeColor =
    vehicle.colorways.find((c) => c.id === selectedColorId) || vehicle.colorways[0];
  const activeMode = modes.find((m) => m.name === activeModeName) || modes[0];

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `HEROINE ${vehicle.name}`,
    description: vehicle.description,
    brand: {
      '@type': 'Brand',
      name: 'HEROINE-EV',
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: vehicle.priceInr,
      availability: 'https://schema.org/PreOrder',
    },
  };

  return (
    <div className="flex flex-col w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      {/* Hero */}
      <section className="relative py-space-2xl bg-deep-black border-b border-surface-border overflow-hidden">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-center">
            <div className="lg:col-span-6 flex flex-col gap-space-md">
              <span className="inline-flex w-max items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-primary font-badge-pill text-badge-pill uppercase tracking-widest">
                {eyebrow}
              </span>
              <h1 className="font-display-hero text-[2.5rem] sm:text-[3rem] md:text-display-hero text-pure-white uppercase leading-none">
                HEROINE {vehicle.name}
              </h1>
              <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
                {heroSubtitle}
              </p>

              {/* Colorway Switcher */}
              <div className="flex flex-col gap-2 pt-1">
                <span className="font-label-data text-label-data uppercase text-telemetry-muted">
                  Colorway: <span className="text-pure-white">{activeColor.name}</span>
                </span>
                <div className="flex items-center gap-3">
                  {vehicle.colorways.map((cw) => {
                    const selected = cw.id === activeColor.id;
                    return (
                      <button
                        key={cw.id}
                        type="button"
                        onClick={() => setSelectedColorId(cw.id)}
                        aria-label={`Select ${cw.name} finish`}
                        aria-pressed={selected}
                        className={`w-8 h-8 rounded-full border-2 transition-transform cursor-pointer ${
                          selected
                            ? 'border-brand-pink scale-110 ring-2 ring-brand-pink/40'
                            : 'border-surface-border hover:scale-105'
                        }`}
                        style={{ backgroundColor: cw.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-space-md pt-2">
                <Link
                  href={`/reserve?model=${vehicle.slug}&color=${activeColor.id}`}
                  className="px-space-xl py-3.5 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-brand-pink halo-pink-lg transition-colors"
                >
                  Reserve {vehicle.name} — {vehicle.priceFormatted}
                </Link>
                <Link
                  href={`/test-ride/book?model=${vehicle.slug}`}
                  className="px-space-xl py-3.5 rounded-full border border-primary/50 text-primary font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-primary/10 transition-colors"
                >
                  Book Priority Test Ride
                </Link>
              </div>
              <p className="font-mono text-xs text-telemetry-muted">
                Estimated EMI from {vehicle.emiMonthly} · Ex-showroom allocation hold (HELD)
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-2xl bg-pure-white p-6 md:p-8 flex items-center justify-center border border-surface-border shadow-2xl">
                <StitchImage
                  src={activeColor.image || vehicle.image}
                  alt={`HEROINE ${vehicle.name} electric scooter in ${activeColor.name}`}
                  priority
                  className="w-full max-h-[420px] object-contain object-center transition-all duration-300"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-space-lg mt-space-2xl pt-space-xl border-t border-surface-border">
            <TelemetryMetric
              value={vehicle.specs.acceleration.replace('s', '')}
              unit="SEC"
              label="0–40 KM/H Sprint"
              accent="secondary"
            />
            <TelemetryMetric
              value={String(vehicle.specs.rangeNumber)}
              unit="KM"
              label="Certified IDC Range"
              accent="primary"
            />
            <TelemetryMetric
              value={String(vehicle.specs.topSpeedNumber)}
              unit="KM/H"
              label="True Top Velocity"
              accent="neutral"
            />
            <TelemetryMetric
              value={vehicle.specs.weight.split(' ')[0]}
              unit="KG"
              label="Kerb Weight"
              accent="neutral"
            />
          </div>
        </Container>
      </section>

      {/* Design Philosophy + Riding Modes */}
      <section className="py-space-2xl bg-onyx border-b border-surface-border">
        <Container>
          <Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-start">
              <div className="lg:col-span-5 flex flex-col gap-space-md">
                <span className="font-label-data text-label-data uppercase text-primary">
                  Architecture & Engineering
                </span>
                <h2 className="font-headline-lg text-headline-lg text-pure-white uppercase">
                  {philosophyTitle}
                </h2>
                <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                  {philosophyBody}
                </p>
                <div className="p-4 rounded-xl bg-surface-dark border border-surface-border flex flex-col gap-1">
                  <span className="font-label-data text-label-data uppercase text-telemetry-muted">
                    Battery & Charging
                  </span>
                  <span className="font-body-md text-pure-white font-medium">
                    {vehicle.specs.battery}
                  </span>
                  <span className="font-body-sm text-on-surface-variant">
                    {vehicle.specs.chargingTime} · SuperGrid™ 90s Swap Compatible
                  </span>
                </div>
              </div>

              <div className="lg:col-span-7 bg-surface-dark rounded-2xl border border-surface-border p-space-lg">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-space-md border-b border-surface-border">
                  <div>
                    <span className="font-label-data text-label-data uppercase text-secondary">
                      Drive Mode Telemetry
                    </span>
                    <h3 className="font-headline-md text-headline-md text-pure-white">
                      {activeMode.name} Profile
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2" role="tablist" aria-label="Riding modes">
                    {modes.map((m) => {
                      const active = m.name === activeMode.name;
                      return (
                        <button
                          key={m.name}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setActiveModeName(m.name)}
                          className={`px-3.5 py-1.5 rounded-full font-badge-pill text-badge-pill uppercase cursor-pointer transition-colors ${
                            active
                              ? 'bg-primary text-deep-black'
                              : 'bg-onyx border border-surface-border text-telemetry-muted hover:text-pure-white'
                          }`}
                        >
                          {m.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="font-body-md text-on-surface-variant py-space-md">
                  {activeMode.desc}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-md">
                  <div className="p-4 rounded-xl bg-onyx border border-surface-border">
                    <span className="font-label-data text-label-data uppercase text-telemetry-muted">
                      Projected Range
                    </span>
                    <p className="font-mono text-2xl font-bold text-primary mt-1">
                      {activeMode.range}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-onyx border border-surface-border">
                    <span className="font-label-data text-label-data uppercase text-telemetry-muted">
                      Top Velocity
                    </span>
                    <p className="font-mono text-2xl font-bold text-pure-white mt-1">
                      {activeMode.topSpeed}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-onyx border border-surface-border">
                    <span className="font-label-data text-label-data uppercase text-telemetry-muted">
                      0–40 km/h Sprint
                    </span>
                    <p className="font-mono text-2xl font-bold text-secondary mt-1">
                      {activeMode.accel}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* Precision Assembly Architecture */}
      <section className="py-space-xl bg-deep-black border-b border-surface-border">
        <Container>
          <PrecisionAssembly
            title={`${vehicle.name} Chassis & Powertrain Stack`}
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
                spec: vehicle.specs.range,
                description: 'Swappable 60V 30Ah modules with IP67 thermal encapsulation.',
              },
              {
                id: 'drive',
                code: 'LYR-03',
                title: 'PMSM Torque Drive',
                spec: vehicle.specs.topSpeed,
                description: `Vector-controlled propulsion delivering ${vehicle.specs.acceleration} launch response.`,
              },
            ]}
          />
        </Container>
      </section>

      {/* Full Specifications */}
      <section className="py-space-2xl bg-deep-black border-b border-surface-border">
        <Container>
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-space-xl">
              <div>
                <span className="font-label-data text-label-data uppercase text-primary">
                  Verified Engineering Sheet
                </span>
                <h2 className="font-headline-lg text-headline-lg text-pure-white uppercase">
                  Technical Specifications
                </h2>
              </div>
              <Link
                href="/vehicles/compare"
                className="inline-flex items-center gap-2 font-badge-pill text-badge-pill uppercase text-primary hover:underline"
              >
                Compare All HEROINE-EV Models
                <Icon name="arrow_forward" className="text-[16px]" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {techSpecs.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-xl bg-surface-dark border border-surface-border"
                >
                  <span className="font-label-data text-label-data uppercase text-telemetry-muted">
                    {row.label}
                  </span>
                  <span className="font-mono text-sm text-pure-white sm:text-right">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </Reveal>
        </Container>
      </section>

      {/* Model FAQs */}
      <section className="py-space-2xl bg-onyx">
        <Container>
          <Reveal>
            <h2 className="font-headline-lg text-headline-lg text-pure-white uppercase mb-space-lg">
              {vehicle.name} Questions
            </h2>
            <div className="flex flex-col gap-3 max-w-3xl">
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-xl bg-surface-dark border border-surface-border overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between text-left cursor-pointer"
                    >
                      <span className="font-body-md font-medium text-pure-white pr-4">
                        {item.q}
                      </span>
                      <Icon
                        name={isOpen ? 'expand_less' : 'expand_more'}
                        className="text-primary shrink-0"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 font-body-sm text-on-surface-variant border-t border-surface-border/60 pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Reveal>
        </Container>
      </section>
    </div>
  );
}
