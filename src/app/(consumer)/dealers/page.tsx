'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { EXPERIENCE_STUDIOS } from '@/data/ecosystem';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';

const CITIES = ['All Cities', 'Bengaluru', 'Mumbai', 'Delhi NCR'];

export default function DealersLocatorPage() {
  const [cityFilter, setCityFilter] = useState('All Cities');
  const [query, setQuery] = useState('');
  const [swapOnly, setSwapOnly] = useState(false);
  const [selectedId, setSelectedId] = useState(EXPERIENCE_STUDIOS[0].id);

  const studios = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXPERIENCE_STUDIOS.filter((s) => {
      if (cityFilter !== 'All Cities' && s.city !== cityFilter) return false;
      if (swapOnly && s.fastSwapBays === 0) return false;
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.city.toLowerCase().includes(q) &&
        !s.pinCode.includes(q) &&
        !s.address.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [cityFilter, query, swapOnly]);

  const activeStudio = studios.find((s) => s.id === selectedId) || studios[0] || EXPERIENCE_STUDIOS[0];

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-xl">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-space-lg">
          <div>
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              Geo-Locator // Matrix v2.4 · Demo Studios
            </span>
            <h1 className="font-headline-lg text-headline-lg-mobile md:text-display-hero text-pure-white uppercase mt-1">
              Experience Studios &amp; Hubs
            </h1>
          </div>
          <div className="px-4 py-2 rounded-full bg-surface-dark border border-surface-border font-label-data text-xs text-primary">
            SUPERGRID UP-TIME: 99.84% (DEMO)
          </div>
        </div>

        {/* Search & City Filter Bar */}
        <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border mb-space-lg flex flex-col lg:flex-row gap-4 justify-between">
          <div className="flex-1 flex items-center gap-2 bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2 focus-within:border-primary">
            <Icon name="search" className="text-telemetry-muted text-[20px]" />
            <label htmlFor="dealer-search" className="sr-only">
              Search studios by city, area, or PIN code
            </label>
            <input
              id="dealer-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Indiranagar, Koramangala, 560038, Mumbai..."
              className="w-full bg-transparent text-pure-white text-sm outline-none placeholder-telemetry-muted"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {CITIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCityFilter(c)}
                className={`px-3.5 py-2 rounded-full font-badge-pill text-badge-pill uppercase cursor-pointer ${
                  cityFilter === c
                    ? 'bg-primary text-deep-black'
                    : 'bg-surface-container-lowest border border-surface-border text-telemetry-muted hover:text-pure-white'
                }`}
              >
                {c}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSwapOnly((v) => !v)}
              aria-pressed={swapOnly}
              className={`px-3.5 py-2 rounded-full font-badge-pill text-badge-pill uppercase border cursor-pointer ${
                swapOnly
                  ? 'border-brand-pink bg-secondary-container text-pure-white'
                  : 'border-surface-border text-telemetry-muted'
              }`}
            >
              90s Swap Ready
            </button>
          </div>
        </div>

        {/* Split Locator Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-stretch">
          <div className="lg:col-span-5 flex flex-col gap-3 max-h-[640px] overflow-y-auto pr-1">
            {studios.map((studio) => {
              const selected = studio.id === activeStudio.id;
              return (
                <div
                  key={studio.id}
                  onClick={() => setSelectedId(studio.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelectedId(studio.id);
                  }}
                  className={`p-space-md rounded-2xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-surface-dark border-primary halo-green'
                      : 'bg-surface-dark border-surface-border hover:border-outline'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-badge-pill text-[10px] text-primary uppercase">
                        {studio.isFlagship ? 'Flagship 01' : studio.city} · Demo Location
                      </span>
                      <h2 className="font-headline-sm text-pure-white mt-0.5">{studio.name}</h2>
                    </div>
                    <span className="text-xs font-mono text-secondary">{studio.fastSwapBays} bays</span>
                  </div>
                  <p className="text-xs text-telemetry-muted mt-2">{studio.address}</p>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {studio.amenities.slice(0, 3).map((a) => (
                      <span
                        key={a}
                        className="px-2 py-0.5 rounded-full bg-surface-container-lowest border border-surface-border text-[10px] text-on-surface-variant"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-surface-border">
                    <Link
                      href={`/test-ride/book?studio=${studio.slug}`}
                      className="px-4 py-1.5 rounded-full bg-primary text-deep-black font-badge-pill text-[10px] uppercase"
                    >
                      Book Test Ride
                    </Link>
                    {studio.isFlagship && (
                      <Link
                        href="/dealers/indiranagar"
                        className="px-4 py-1.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-[10px] uppercase hover:border-primary"
                      >
                        Studio Profile →
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive Map Canvas */}
          <div className="lg:col-span-7 relative min-h-[460px] rounded-2xl overflow-hidden border border-surface-border bg-surface-dark">
            <StitchImage
              src="/images/stitch/25-monolithic-hyper-minimalist-concrete-57485770.jpg"
              alt="HEROINE Studio Architectural Locator Map"
              className="w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/30 to-deep-black/40" />

            {/* Interactive Pins */}
            {studios.map((s) => {
              const isSelected = s.id === activeStudio.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  style={{ left: `${s.coordinates.x}%`, top: `${s.coordinates.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full border text-xs font-badge-pill uppercase transition-all cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-primary text-deep-black border-pure-white scale-110 z-20 halo-green-lg'
                      : 'bg-surface-dark/95 text-pure-white border-surface-border hover:border-primary z-10'
                  }`}
                >
                  <Icon name="electric_scooter" className="text-[14px]" />
                  <span>{s.name.replace('HEROINE ', '').slice(0, 18)}</span>
                </button>
              );
            })}

            {/* Selected Hub Card Overlay */}
            <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-surface-dark/95 backdrop-blur-md border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="font-badge-pill text-[10px] text-primary uppercase">
                  DEMO // SAMPLE LOCATION · {activeStudio.hours}
                </span>
                <h3 className="font-headline-sm text-pure-white">{activeStudio.name}</h3>
                <p className="text-xs text-telemetry-muted">{activeStudio.address}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Link
                  href={`/test-ride/book?studio=${activeStudio.slug}`}
                  className="px-4 py-2 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase"
                >
                  Reserve Slot
                </Link>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
