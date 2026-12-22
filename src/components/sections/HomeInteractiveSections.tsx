'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { VEHICLES } from '@/data/vehicles';
import { calculateCommuteSavings, formatInr } from '@/lib/formatters';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import { Container } from '@/components/ui/Container';
import { TelemetryCounter } from '@/components/motion/TelemetryCounter';
import { KineticReveal } from '@/components/motion/KineticReveal';

export function VehicleLineupSection() {
  const [filter, setFilter] = useState<'all' | 'performance' | 'touring' | 'urban'>('all');
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({
    'pulse-s': 'cyber-quartz',
    'apex-gt': 'midnight-core',
    'veloce-urban': 'pure-polar',
  });

  const filteredVehicles = VEHICLES.filter((v) => {
    if (filter === 'all') return true;
    return v.category === filter;
  });

  return (
    <section id="vehicles" className="w-full bg-deep-black py-space-2xl border-b border-surface-border">
      <Container>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md mb-space-xl">
          <div className="flex flex-col gap-space-xs">
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              Odisha-Ready Lineup
            </span>
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg uppercase text-pure-white">
              Engineered For Everyday Electric Riding
            </h2>
            <p className="font-body-md text-body-md text-telemetry-muted">
              Three electric scooters for city commutes, weekend rides, and long-distance touring.
              Published specifications shown; confirm final delivery details before purchase.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter vehicle lineup"
            className="inline-flex flex-wrap p-1 bg-surface-dark rounded-2xl sm:rounded-full border border-surface-border max-w-full"
          >
            {[
              { id: 'all', label: 'All Models' },
              { id: 'performance', label: 'Supersport' },
              { id: 'touring', label: 'Touring' },
              { id: 'urban', label: 'City' },
            ].map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  aria-pressed={active}
                  type="button"
                  onClick={() => setFilter(tab.id as typeof filter)}
                  className={`px-space-md py-1.5 rounded-full font-badge-pill text-badge-pill uppercase transition-all cursor-pointer ${
                    active
                      ? 'bg-primary text-deep-black'
                      : 'text-telemetry-muted hover:text-pure-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div key={filter} className="grid grid-cols-1 md:grid-cols-3 gap-gutter kml-panel-enter">
          {filteredVehicles.map((vehicle, idx) => {
            const activeColorId = selectedColors[vehicle.id] || vehicle.colorways[0].id;
            const activeColor =
              vehicle.colorways.find((c) => c.id === activeColorId) || vehicle.colorways[0];

            const hoverBorder =
              vehicle.accent === 'primary'
                ? 'hover:border-primary/50'
                : vehicle.accent === 'secondary'
                  ? 'hover:border-secondary/50'
                  : 'hover:border-pure-white/40';

            const badgeColor =
              vehicle.accent === 'primary'
                ? 'text-primary border-primary/30'
                : vehicle.accent === 'secondary'
                  ? 'text-secondary border-secondary/30'
                  : 'text-pure-white border-surface-border';

            const priceColor =
              vehicle.accent === 'primary'
                ? 'text-primary'
                : vehicle.accent === 'secondary'
                  ? 'text-secondary'
                  : 'text-pure-white';

            const ctaClass =
              vehicle.accent === 'primary'
                ? 'bg-primary text-deep-black hover:bg-primary-fixed'
                : vehicle.accent === 'secondary'
                  ? 'bg-secondary-container text-pure-white hover:bg-brand-pink'
                  : 'border border-surface-border text-pure-white hover:bg-surface-bright hover:border-primary';

            const detailHref = `/vehicles/${vehicle.slug}`;

            return (
              <KineticReveal key={vehicle.id} family="precision" delayMs={idx * 90}>
              <article
                className={`kml-card-precision group flex flex-col bg-surface-dark rounded-lg border border-surface-border ${hoverBorder} overflow-hidden h-full`}
              >
                <div className="relative h-64 w-full bg-pure-white p-4 flex items-center justify-center overflow-hidden">
                  <StitchImage
                    key={activeColor.id}
                    src={activeColor.image || vehicle.image}
                    alt={`${vehicle.alt} (${activeColor.name})`}
                    className="kml-swatch-swap max-h-56 w-auto object-contain object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <span
                    className={`absolute top-space-md left-space-md px-space-sm py-1 bg-surface-dark/90 backdrop-blur-md font-badge-pill text-badge-pill uppercase rounded-full border ${badgeColor}`}
                  >
                    {vehicle.badge}
                  </span>
                </div>

                <div className="p-space-lg flex flex-col flex-1 justify-between">
                  <div>
                    <div className="flex items-baseline justify-between mb-space-xs">
                      <h3 className="font-headline-md text-headline-md text-pure-white uppercase">
                        {vehicle.name}
                      </h3>
                      <span className={`font-headline-sm text-headline-sm ${priceColor}`}>
                        {vehicle.priceFormatted}
                      </span>
                    </div>
                    <p className="font-body-sm text-body-sm text-telemetry-muted mb-space-md">
                      {vehicle.description}
                    </p>

                    <div className="grid grid-cols-3 gap-space-xs py-space-sm border-y border-surface-border mb-space-md text-center">
                      <div>
                        <div className="font-headline-sm text-headline-sm text-pure-white">
                          {vehicle.specs.acceleration}
                        </div>
                        <div className="font-label-data text-[10px] text-telemetry-muted uppercase">
                          0-40 km/h
                        </div>
                      </div>
                      <div>
                        <div className="font-headline-sm text-headline-sm text-pure-white">
                          {vehicle.specs.range}
                        </div>
                        <div className="font-label-data text-[10px] text-telemetry-muted uppercase">
                          Range
                        </div>
                      </div>
                      <div>
                        <div className="font-headline-sm text-headline-sm text-pure-white">
                          {vehicle.specs.topSpeed}
                        </div>
                        <div className="font-label-data text-[10px] text-telemetry-muted uppercase">
                          Top Speed
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-space-xs mb-space-lg">
                      <span className="font-label-data text-label-data text-telemetry-muted uppercase mr-1">
                        Color:
                      </span>
                      {vehicle.colorways.map((cw) => {
                        const isSelected = cw.id === activeColor.id;
                        return (
                          <button
                            key={cw.id}
                            type="button"
                            title={cw.name}
                            aria-label={`Select ${vehicle.name} colorway ${cw.name}`}
                            aria-pressed={isSelected}
                            onClick={() =>
                              setSelectedColors((prev) => ({ ...prev, [vehicle.id]: cw.id }))
                            }
                            style={{ backgroundColor: cw.hex }}
                            className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                              isSelected
                                ? `border-2 ${cw.ringClass} scale-110`
                                : 'border border-surface-border hover:scale-105'
                            }`}
                          />
                        );
                      })}
                      <span className="text-[11px] font-body-sm text-telemetry-muted ml-1">
                        {activeColor.name}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-space-sm pt-space-xs">
                    <Link
                      href={`/vehicles/configure?model=${vehicle.id}&color=${activeColor.id}`}
                      aria-label={`Configure ${vehicle.name} in ${activeColor.name}`}
                      className={`kml-cta-torque flex-1 py-2.5 rounded-full font-badge-pill text-badge-pill uppercase tracking-widest text-center ${ctaClass}`}
                    >
                      Configure
                    </Link>
                    <Link
                      href={detailHref}
                      aria-label={`View ${vehicle.name} details`}
                      className="kml-regen-chip p-2.5 rounded-full border border-surface-border text-pure-white hover:border-primary flex items-center justify-center"
                    >
                      <Icon name="arrow_outward" className="text-[18px]" />
                    </Link>
                  </div>
                </div>
              </article>
              </KineticReveal>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

export function SavingsTeaserSection() {
  const [dailyKm, setDailyKm] = useState(35);
  const { annualPetrol, annualEv, threeYearSavings } = calculateCommuteSavings(dailyKm);

  return (
    <section
      id="savings-calculator"
      className="w-full bg-deep-black py-space-2xl border-b border-surface-border"
    >
      <Container>
        <div className="bg-surface-dark rounded-xl border border-surface-border p-space-lg lg:p-space-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-center">
            <div className="lg:col-span-5 flex flex-col gap-space-sm">
              <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
                Running-Cost Estimator
              </span>
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
                Estimate Your Savings.
              </h2>
              <p className="font-body-md text-body-md text-telemetry-muted">
                Illustrative estimate using standard petrol and domestic electricity assumptions.
                The HEROINE Pulse S running cost depends on local electricity tariff, riding style,
                and battery condition.
              </p>
              <div className="flex items-center gap-space-md pt-space-md">
                <Link
                  href="/charging/calculator"
                  className="inline-flex items-center gap-space-xs px-space-md py-2.5 rounded-full bg-surface border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary transition-all"
                >
                  <span>Open Full ROI Calculator</span>
                  <Icon name="calculate" className="text-[16px]" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 bg-surface-container-lowest p-space-lg rounded-lg border border-surface-border flex flex-col gap-space-lg">
              <div>
                <div className="flex justify-between items-center mb-space-sm">
                  <label
                    htmlFor="home-commute-slider"
                    className="font-label-data text-label-data text-pure-white uppercase"
                  >
                    Your Daily Commute Distance
                  </label>
                  <span className="font-headline-sm text-headline-sm text-primary font-mono">
                    {dailyKm} KM
                  </span>
                </div>
                <input
                  id="home-commute-slider"
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={dailyKm}
                  onChange={(e) => setDailyKm(Number(e.target.value))}
                  className="w-full accent-primary bg-surface-border h-2 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-telemetry-muted font-label-data text-[11px] mt-1">
                  <span>10 KM</span>
                  <span>50 KM</span>
                  <span>100 KM</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md pt-space-sm border-t border-surface-border">
                <div className="flex flex-col">
                  <span className="font-label-data text-label-data text-telemetry-muted uppercase">
                    Standard Petrol 125cc
                  </span>
                  <span className="font-headline-md text-headline-md text-telemetry-muted line-through">
                    <TelemetryCounter value={annualPetrol} formatter={(n) => `${formatInr(n)}/yr`} />
                  </span>
                  <span className="font-body-sm text-body-sm text-telemetry-muted mt-0.5">
                    Based on ₹103/L fuel
                  </span>
                </div>

                <div className="flex flex-col bg-primary/10 p-space-sm rounded-md border border-primary/20">
                  <span className="font-label-data text-label-data text-primary uppercase">
                    HEROINE Pulse S
                  </span>
                  <span className="font-headline-md text-headline-md text-primary font-bold">
                    <TelemetryCounter value={annualEv} formatter={(n) => `${formatInr(n)}/yr`} />
                  </span>
                  <span className="font-body-sm text-body-sm text-pure-white mt-0.5">
                    Dual-Cell Efficiency
                  </span>
                </div>
              </div>

              <div className="p-space-sm bg-surface-dark rounded border border-surface-border flex items-center justify-between gap-2">
                <span className="font-label-data text-label-data text-pure-white uppercase">
                  Net 3-Year Pocket Savings:
                </span>
                <span className="font-headline-sm text-headline-sm text-secondary font-bold">
                  <TelemetryCounter value={threeYearSavings} formatter={formatInr} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

export function CockpitMockupCard() {
  const [unlocked, setUnlocked] = useState(false);
  const [bootOpen, setBootOpen] = useState(false);
  const [preCool, setPreCool] = useState(false);

  return (
    <div className="w-full max-w-md bg-surface-dark p-space-md rounded-2xl border border-surface-border shadow-[0_0_50px_rgba(96,221,156,0.15)]">
      <div className="bg-surface-container-lowest rounded-xl p-space-md flex flex-col gap-space-md border border-surface-border/50">
        <div className="flex items-center justify-between pb-space-xs border-b border-surface-border">
          <div className="flex items-center gap-space-xs">
            <Icon name="bluetooth_connected" className="text-primary text-[18px]" />
            <span className="font-label-data text-label-data text-pure-white">
              COCKPIT PREVIEW · ILLUSTRATIVE
            </span>
          </div>
          <span className="font-badge-pill text-badge-pill text-secondary uppercase">
            {preCool ? 'PRE-COOL PREVIEW' : 'DEMO STATE'}
          </span>
        </div>

        {/* Illustrative Telemetry Graphic */}
        <div className="relative flex flex-col items-center justify-center py-space-sm">
          <svg className="w-48 h-48 -rotate-90" viewBox="0 0 120 120" aria-label="Illustrative range gauge preview">
            <circle cx="60" cy="60" r="50" fill="transparent" stroke="#242424" strokeWidth="8" />
            <circle
              cx="60"
              cy="60"
              r="50"
              fill="transparent"
              stroke="#60dd9c"
              strokeDasharray="314"
              strokeDashoffset="65"
              strokeLinecap="round"
              strokeWidth="8"
            />
          </svg>
          <div className="absolute flex flex-col items-center justify-center text-center">
            <span className="font-display-hero text-headline-lg text-pure-white leading-none">
              142
            </span>
            <span className="font-label-data text-label-data text-telemetry-muted uppercase mt-1">
              KM REMAINING (PREVIEW)
            </span>
            <span className="font-badge-pill text-[10px] text-primary uppercase mt-1">
              NOT LIVE VEHICLE DATA
            </span>
          </div>
        </div>

        {/* Interactive Quick Command Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-xs text-center">
          <button
            type="button"
            onClick={() => setUnlocked((v) => !v)}
            aria-pressed={unlocked}
            className={`p-space-sm rounded-md border transition-all cursor-pointer ${
              unlocked
                ? 'bg-primary/15 border-primary text-primary'
                : 'bg-surface border-surface-border hover:border-primary text-pure-white'
            }`}
          >
            <Icon name={unlocked ? 'lock_open' : 'lock'} className="text-[20px] block mx-auto text-primary" />
            <span className="font-label-data text-[10px] uppercase mt-1 block">
              {unlocked ? 'Unlocked' : 'Unlock'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setBootOpen((v) => !v)}
            aria-pressed={bootOpen}
            className={`p-space-sm rounded-md border transition-all cursor-pointer ${
              bootOpen
                ? 'bg-secondary-container/25 border-brand-pink text-secondary'
                : 'bg-surface border-surface-border hover:border-secondary text-pure-white'
            }`}
          >
            <Icon
              name="airline_seat_recline_extra"
              className="text-[20px] block mx-auto text-secondary"
            />
            <span className="font-label-data text-[10px] uppercase mt-1 block">
              {bootOpen ? 'Boot Open' : 'Open Boot'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPreCool((v) => !v)}
            aria-pressed={preCool}
            className={`p-space-sm rounded-md border transition-all cursor-pointer ${
              preCool
                ? 'bg-primary/15 border-primary text-primary'
                : 'bg-surface border-surface-border hover:border-primary text-pure-white'
            }`}
          >
            <Icon name="air" className="text-[20px] block mx-auto text-primary" />
            <span className="font-label-data text-[10px] uppercase mt-1 block">
              {preCool ? 'Cooling On' : 'Pre-Cool'}
            </span>
          </button>
        </div>

        {/* Illustrative Interaction Log */}
        <div className="bg-surface p-space-sm rounded-md border border-surface-border flex items-center justify-between">
          <div>
            <span className="font-label-data text-[11px] text-telemetry-muted uppercase">
              Illustrative Preview State
            </span>
            <div className="font-headline-sm text-body-md text-pure-white">
              Interface Demo Controls
            </div>
          </div>
          <span className="font-label-data text-[10px] text-primary uppercase">DEMO</span>
        </div>
      </div>
    </div>
  );
}

export function DealerBannerSearch() {
  const router = useRouter();
  const [query, setQuery] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/dealers?q=${encodeURIComponent(q)}` : '/dealers');
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col sm:flex-row items-stretch gap-space-xs mt-space-sm max-w-xl"
    >
      <div className="flex-1 flex items-center bg-deep-black rounded-full border border-surface-border px-space-md py-2 focus-within:border-primary">
        <Icon name="pin_drop" className="text-telemetry-muted mr-space-xs text-[20px]" />
        <label htmlFor="home-dealer-search" className="sr-only">
          Enter Odisha city or 6-Digit PIN Code
        </label>
        <input
          id="home-dealer-search"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter Odisha city or PIN Code (e.g. Bhubaneswar or 751001)"
          className="w-full bg-transparent text-pure-white font-body-sm outline-none placeholder-telemetry-muted"
        />
      </div>
      <button
        type="submit"
        className="inline-flex items-center justify-center px-space-xl py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-primary-fixed transition-colors cursor-pointer"
      >
        Search Odisha Network
      </button>
    </form>
  );
}

const HOME_FAQS = [
  {
    q: 'How does the swappable dual-pack battery system work?',
    a: 'The HEROINE Pulse S is designed around two removable HyperDrive™ battery packs. You can charge them inside the vehicle or remove the packs for indoor charging with the compatible dock. Published range and charging figures are shown on the model page; confirm delivered specifications and charging accessories before purchase.',
  },
  {
    q: 'What do the IDC range and real-world range figures mean?',
    a: 'The IDC (Indian Driving Cycle) figure is a standardized laboratory test result. Real-world range varies with rider weight, terrain, weather, tyre pressure, and riding style. Treat published range as an indicative certified figure and ask for a test ride to evaluate your typical route.',
  },
  {
    q: 'What warranty and roadside support is available?',
    a: 'Warranty terms and roadside support coverage are subject to final confirmation. You can review current coverage notes and submit a warranty claim or roadside request through the Ownership portal; submitted requests are routed to the central Odisha operations queue.',
  },
  {
    q: 'How do I get delivery and registration completed?',
    a: 'Share your Odisha district and PIN code during enquiry or reservation. The team will confirm RTO registration documents, applicable state EV incentives, and delivery or handover arrangements. Physical locations are listed only after documentary verification.',
  },
];

export function HomeFaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="flex flex-col gap-space-sm">
      {HOME_FAQS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={item.q}
            className="bg-surface rounded-lg border border-surface-border overflow-hidden"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="w-full p-space-md text-left flex items-center justify-between gap-4 text-pure-white font-headline-sm hover:text-primary transition-colors cursor-pointer"
            >
              <span>{item.q}</span>
              <Icon
                name="expand_more"
                className={`text-[20px] shrink-0 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-primary' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="p-space-md pt-space-sm text-on-surface-variant font-body-sm leading-relaxed border-t border-surface-border/50">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
