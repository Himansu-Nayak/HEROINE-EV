'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { SUPERGRID_HUBS } from '@/data/ecosystem';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';

export default function ChargingLocatorPage() {
  const [filter, setFilter] = useState<'all' | 'swap' | 'hypercharger' | 'hybrid'>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(SUPERGRID_HUBS[0].id);
  const [reservedHubId, setReservedHubId] = useState<string | null>(null);

  const hubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SUPERGRID_HUBS.filter((h) => {
      if (filter !== 'all' && h.type !== filter) return false;
      if (q && !h.name.toLowerCase().includes(q) && !h.area.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [filter, search]);

  const activeHub = hubs.find((h) => h.id === selectedId) || hubs[0] || SUPERGRID_HUBS[0];

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-xl">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-space-lg">
          <div>
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              ODISHA EV CHARGING DISCOVERY // PIB 16 DEC 2025 SOURCE
            </span>
            <h1 className="font-headline-lg text-headline-lg-mobile md:text-display-hero text-pure-white uppercase mt-1">
              Discover EV Charging Across Odisha
            </h1>
            <p className="text-telemetry-muted text-sm mt-1">
              606 installed EV charging stations reported in Odisha (165 fast, 441 slow; PIB PRID=2204635). Live uptime &amp; connector telemetry integration pending.
            </p>
          </div>
          <Link
            href="/charging/coverage"
            className="px-4 py-2 rounded-full bg-surface-dark border border-surface-border hover:border-primary font-mono text-xs text-primary"
          >
            View All 30 Odisha Districts →
          </Link>
        </div>

        {/* Filter Bar */}
        <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border mb-space-lg flex flex-col lg:flex-row gap-4 justify-between">
          <div className="flex-1 flex items-center gap-2 bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2 focus-within:border-primary">
            <Icon name="search" className="text-telemetry-muted text-[20px]" />
            <label htmlFor="hub-search" className="sr-only">
              Search charging hubs
            </label>
            <input
              id="hub-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter Bhubaneswar, Cuttack, Puri, Rourkela, Sambalpur, Berhampur..."
              className="w-full bg-transparent text-pure-white text-sm outline-none placeholder-telemetry-muted"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'All Stations' },
              { id: 'swap', label: '90s Swap' },
              { id: 'hypercharger', label: 'Fast DC' },
              { id: 'hybrid', label: 'Swap + DC Hybrid' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id as typeof filter)}
                className={`px-4 py-2 rounded-full font-badge-pill text-badge-pill uppercase cursor-pointer ${
                  filter === t.id
                    ? 'bg-primary text-deep-black'
                    : 'bg-surface-container-lowest border border-surface-border text-telemetry-muted hover:text-pure-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
          <div className="lg:col-span-5 flex flex-col gap-3">
            {hubs.map((hub) => {
              const selected = hub.id === activeHub.id;
              const isReserved = reservedHubId === hub.id;
              return (
                <div
                  key={hub.id}
                  onClick={() => setSelectedId(hub.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelectedId(hub.id);
                  }}
                  className={`p-space-md rounded-2xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-surface-dark border-primary halo-green'
                      : 'bg-surface-dark border-surface-border hover:border-outline'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-badge-pill text-[10px] text-primary uppercase">
                      {hub.status} · Demo Node
                    </span>
                    <span className="font-mono text-xs text-pure-white">
                      {hub.baysAvailable} / {hub.baysTotal} Ready
                    </span>
                  </div>
                  <h2 className="font-headline-sm text-pure-white mt-1">{hub.name}</h2>
                  <p className="text-xs text-telemetry-muted mt-1">{hub.powerRating}</p>
                  <div className="flex flex-wrap gap-2 mt-4">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReservedHubId(isReserved ? null : hub.id);
                      }}
                      className={`px-4 py-1.5 rounded-full font-badge-pill text-[10px] uppercase cursor-pointer ${
                        isReserved
                          ? 'bg-secondary-container text-pure-white'
                          : 'bg-primary text-deep-black'
                      }`}
                    >
                      {isReserved ? 'Swap Bay Held (Demo)' : 'Reserve Battery Swap'}
                    </button>
                    <Link
                      href="/charging/calculator"
                      onClick={(e) => e.stopPropagation()}
                      className="px-4 py-1.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-[10px] uppercase hover:border-primary"
                    >
                      Cost Sim
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-7 relative min-h-[460px] rounded-2xl overflow-hidden border border-surface-border bg-surface-dark">
            <StitchImage
              src="/images/stitch/06-background-image-fbb766cd.png"
              alt="Bengaluru SuperGrid Telemetry Map"
              className="w-full h-full object-cover opacity-70"
            />
            <div className="absolute inset-0 bg-deep-black/35" />

            {hubs.map((h) => {
              const selected = h.id === activeHub.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setSelectedId(h.id)}
                  style={{ left: `${h.coordinates.x}%`, top: `${h.coordinates.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full border text-xs font-badge-pill uppercase cursor-pointer flex items-center gap-1.5 ${
                    selected
                      ? 'bg-primary text-deep-black border-pure-white scale-110 z-20 halo-green-lg'
                      : 'bg-surface-dark/95 text-pure-white border-surface-border hover:border-primary z-10'
                  }`}
                >
                  <Icon name="battery_charging_full" className="text-[14px]" />
                  <span>{h.area} · {h.baysAvailable}</span>
                </button>
              );
            })}

            <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-surface-dark/95 backdrop-blur-md border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="font-badge-pill text-[10px] text-primary uppercase">
                  SELECTED NODE PREVIEW · {activeHub.swapTime}
                </span>
                <h3 className="font-headline-sm text-pure-white">{activeHub.name}</h3>
                <p className="text-xs text-telemetry-muted">
                  {activeHub.baysAvailable} Fresh Swappable 60V 30Ah Packs Ready (Demo Data)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReservedHubId(activeHub.id)}
                className="px-4 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer shrink-0"
              >
                {reservedHubId === activeHub.id ? 'Held (Demo)' : 'Pre-Reserve Pack'}
              </button>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
