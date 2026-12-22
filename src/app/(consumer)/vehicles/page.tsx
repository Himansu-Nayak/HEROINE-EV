'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { VEHICLES } from '@/data/vehicles';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import { KineticReveal } from '@/components/motion/KineticReveal';

export default function VehiclesCataloguePage() {
  const [category, setCategory] = useState<'all' | 'performance' | 'touring' | 'urban'>('all');
  const [minRange, setMinRange] = useState(100);
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    return VEHICLES.filter((v) => {
      if (category !== 'all' && v.category !== category) return false;
      if (v.specs.rangeNumber < minRange) return false;
      return true;
    });
  }, [category, minRange]);

  return (
    <div className="flex flex-col w-full">
      {/* Header Banner */}
      <section className="relative py-space-2xl bg-deep-black border-b border-surface-border overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <StitchImage
            src="/images/stitch/11-futuristic-matte-black-electric-gran-273c43e8.jpg"
            alt="HEROINE-EV Model Fleet"
            priority
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/70 to-deep-black/40" />
        </div>
        <Container className="relative z-10">
          <KineticReveal family="ignition" immediate>
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-primary font-badge-pill text-badge-pill uppercase tracking-widest mb-4">
              Model Lineup 2025 // Gen 3 Architecture
            </span>
            <h1 className="font-display-hero text-[2.5rem] md:text-display-hero uppercase text-pure-white leading-[1.05]">
              Find Your Kind of Electric.
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant mt-4">
              The HEROINE-EV range is built around published HyperDrive™ battery and powertrain
              specifications, with HEROINE OS connected features planned for future rollout.
            </p>
          </div>
          </KineticReveal>
        </Container>
      </section>

      {/* Filter Toolbar + Grid */}
      <section className="py-space-2xl bg-surface">
        <Container>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md p-space-md rounded-2xl bg-surface-dark border border-surface-border mb-space-xl">
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter by category"
            >
              {[
                { id: 'all', label: `All Models (${VEHICLES.length})` },
                { id: 'performance', label: 'Supersport' },
                { id: 'touring', label: 'Grand Touring' },
                { id: 'urban', label: 'City Lightweight' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={category === tab.id}
                  onClick={() => setCategory(tab.id as typeof category)}
                  className={`px-4 py-2 rounded-full font-badge-pill text-badge-pill uppercase transition-all cursor-pointer ${
                    category === tab.id
                      ? 'bg-primary text-deep-black'
                      : 'bg-surface-container-lowest text-telemetry-muted hover:text-pure-white border border-surface-border'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4">
              <label htmlFor="range-filter" className="font-label-data text-label-data uppercase text-telemetry-muted whitespace-nowrap">
                Min Range: <span className="text-primary">{minRange} km</span>
              </label>
              <input
                id="range-filter"
                type="range"
                min={100}
                max={200}
                step={10}
                value={minRange}
                onChange={(e) => setMinRange(Number(e.target.value))}
                className="w-36 accent-primary cursor-pointer"
              />
            </div>
          </div>

          <div key={`${category}-${minRange}`} className="grid grid-cols-1 gap-space-xl kml-panel-enter">
            {filtered.length === 0 ? (
              <div className="p-space-2xl rounded-2xl bg-surface-dark border border-surface-border text-center">
                <p className="font-headline-sm text-pure-white">No models match {minRange} km+ in this category.</p>
                <button
                  type="button"
                  onClick={() => {
                    setCategory('all');
                    setMinRange(100);
                  }}
                  className="mt-4 px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              filtered.map((vehicle, idx) => {
                const activeColor =
                  vehicle.colorways.find((c) => c.id === selectedColors[vehicle.id]) ||
                  vehicle.colorways[0];

                return (
                  <KineticReveal key={vehicle.id} family="precision" delayMs={idx * 90}>
                  <article
                    className="kml-card-precision grid grid-cols-1 lg:grid-cols-12 rounded-2xl bg-surface-dark border border-surface-border overflow-hidden hover:border-primary/50"
                  >
                    <div className="lg:col-span-5 relative min-h-[280px] bg-pure-white p-4 flex items-center justify-center overflow-hidden">
                      <StitchImage
                        key={activeColor.id}
                        src={activeColor.image || vehicle.image}
                        alt={`${vehicle.name} — ${activeColor.name}`}
                        className="kml-swatch-swap max-h-[260px] w-auto object-contain"
                      />
                      <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-surface-dark/90 border border-primary/40 text-primary font-badge-pill text-badge-pill uppercase">
                        {vehicle.badge}
                      </span>
                    </div>

                    <div className="lg:col-span-7 p-space-lg lg:p-space-xl flex flex-col justify-between gap-space-lg">
                      <div>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-md text-pure-white uppercase">
                            HEROINE {vehicle.name}
                          </h2>
                          <div className="text-right">
                            <span className="font-headline-md text-primary font-bold">
                              {vehicle.priceFormatted}
                            </span>
                            <span className="block text-xs font-label-data text-telemetry-muted">
                              EMI from {vehicle.emiMonthly}
                            </span>
                          </div>
                        </div>
                        <p className="text-on-surface-variant font-body-md mt-2">
                          {vehicle.description}
                        </p>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 my-4 border-y border-surface-border">
                          <div>
                            <div className="font-headline-sm text-pure-white">{vehicle.specs.acceleration}</div>
                            <div className="font-label-data text-[10px] text-telemetry-muted uppercase">0-40 km/h</div>
                          </div>
                          <div>
                            <div className="font-headline-sm text-primary">{vehicle.specs.range}</div>
                            <div className="font-label-data text-[10px] text-telemetry-muted uppercase">IDC Range</div>
                          </div>
                          <div>
                            <div className="font-headline-sm text-pure-white">{vehicle.specs.topSpeed}</div>
                            <div className="font-label-data text-[10px] text-telemetry-muted uppercase">Top Speed</div>
                          </div>
                          <div>
                            <div className="font-headline-sm text-pure-white">{vehicle.specs.chargingTime.split(' ')[0]} min</div>
                            <div className="font-label-data text-[10px] text-telemetry-muted uppercase">0-80% Dock</div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-label-data text-label-data uppercase text-telemetry-muted">
                            Finish:
                          </span>
                          {vehicle.colorways.map((cw) => {
                            const selected = cw.id === activeColor.id;
                            return (
                              <button
                                key={cw.id}
                                type="button"
                                aria-label={`Select ${vehicle.name} finish ${cw.name}`}
                                aria-pressed={selected}
                                onClick={() =>
                                  setSelectedColors((prev) => ({ ...prev, [vehicle.id]: cw.id }))
                                }
                                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-label-data cursor-pointer transition-all ${
                                  selected
                                    ? 'border-primary bg-primary/10 text-pure-white'
                                    : 'border-surface-border text-telemetry-muted hover:text-pure-white'
                                }`}
                              >
                                <span
                                  className="w-3 h-3 rounded-full border border-white/30"
                                  style={{ backgroundColor: cw.hex }}
                                />
                                <span>{cw.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          href={`/reserve?model=${vehicle.id}&color=${activeColor.id}`}
                          className="px-6 py-3 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-brand-pink transition-all"
                        >
                          Configure &amp; Reserve
                        </Link>
                        <Link
                          href={`/vehicles/${vehicle.slug}`}
                          className="px-6 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:border-primary hover:text-primary transition-all"
                        >
                          {`Full ${vehicle.name} Dossier`}
                        </Link>
                        <Link
                          href={`/test-ride/book?model=${vehicle.id}`}
                          className="px-5 py-3 rounded-full text-primary font-badge-pill text-badge-pill uppercase tracking-widest hover:underline inline-flex items-center gap-1"
                        >
                          <span>Book Test Ride</span>
                          <Icon name="arrow_forward" className="text-[16px]" />
                        </Link>
                      </div>
                    </div>
                  </article>
                  </KineticReveal>
                );
              })
            )}
          </div>

          {/* Official Specifications Strip */}
          <div className="mt-space-xl rounded-2xl bg-pure-white p-6 border border-surface-border flex flex-col items-center gap-3">
            <span className="font-badge-pill text-[11px] uppercase text-deep-black tracking-widest">
              Official Feature &amp; Specification Highlights
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/specifications/scooter-specifications-strip.png"
              alt="Hydraulic Suspension, USB Charging, 5-6 HRS Charging Time, 100-150 KG Load Capacity, Available Colors"
              width={875}
              height={285}
              loading="lazy"
              className="w-full max-w-[680px] h-auto object-contain"
            />
          </div>

          {/* Comparison Prompt */}
          <div className="mt-space-2xl p-space-xl rounded-2xl bg-deep-black border border-surface-border flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h2 className="font-headline-md text-pure-white uppercase">
                Not sure which model fits your commute?
              </h2>
              <p className="text-telemetry-muted mt-1">
                Compare Pulse S, Apex GT, and Veloce Urban side-by-side across torque, battery bays,
                and real-world range.
              </p>
            </div>
            <Link
              href="/vehicles/compare"
              className="px-space-xl py-3.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-primary-fixed shrink-0"
            >
              Launch Comparison Matrix
            </Link>
          </div>
        </Container>
      </section>
    </div>
  );
}
