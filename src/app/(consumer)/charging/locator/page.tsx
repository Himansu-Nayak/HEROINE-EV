'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ODISHA_CHARGING_DISCOVERY } from '@/data/odisha';
import {
  ODISHA_NETWORK_DISCLOSURE,
  ODISHA_VERIFIED_NETWORK,
} from '@/data/odisha-network';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';

const REGIONS = ['ALL', 'Coastal', 'Central', 'Northern', 'Southern', 'Western'] as const;

export default function ChargingLocatorPage() {
  const [region, setRegion] = useState<(typeof REGIONS)[number]>('ALL');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(ODISHA_CHARGING_DISCOVERY[0].id);

  const nodes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ODISHA_CHARGING_DISCOVERY.filter((n) => {
      if (region !== 'ALL' && n.region !== region) return false;
      if (!q) return true;
      return (
        n.districtName.toLowerCase().includes(q) ||
        n.primaryCity.toLowerCase().includes(q)
      );
    });
  }, [region, search]);

  const activeNode =
    nodes.find((n) => n.id === selectedId) || nodes[0] || ODISHA_CHARGING_DISCOVERY[0];

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-xl">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-space-lg">
          <div>
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              ODISHA EV CHARGING DISCOVERY // SOURCE-QUALIFIED
            </span>
            <h1 className="font-headline-lg text-headline-lg-mobile md:text-display-hero text-pure-white uppercase mt-1">
              Discover EV Charging Across Odisha
            </h1>
            <p className="text-telemetry-muted text-sm mt-2 max-w-3xl">
              {ODISHA_VERIFIED_NETWORK.reportedStatewideInstalledStations} installed EV charging
              stations ({ODISHA_VERIFIED_NETWORK.reportedFastChargers} fast,{' '}
              {ODISHA_VERIFIED_NETWORK.reportedSlowChargers} slow) were reported statewide in
              Odisha by PIB PRID=2204635 (16 Dec 2025). Per-district counts, coordinates, live
              uptime, and HEROINE-EV affiliation are not yet verified — so no station pins are
              shown.
            </p>
          </div>
          <Link
            href="/charging/coverage"
            className="px-4 py-2 rounded-full bg-surface-dark border border-surface-border hover:border-primary font-mono text-xs text-primary"
          >
            View All 30 Odisha Districts →
          </Link>
        </div>

        {/* Source & Verification Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-space-lg">
          <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="font-label-data text-[11px] text-telemetry-muted uppercase block">
              Reported Statewide
            </span>
            <span className="font-headline-md text-headline-md text-pure-white">
              {ODISHA_VERIFIED_NETWORK.reportedStatewideInstalledStations}
            </span>
            <span className="text-[11px] text-telemetry-muted block">Installed stations (PIB)</span>
          </div>
          <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="font-label-data text-[11px] text-telemetry-muted uppercase block">
              Fast / Slow Reported
            </span>
            <span className="font-headline-md text-headline-md text-primary">
              {ODISHA_VERIFIED_NETWORK.reportedFastChargers} /{' '}
              {ODISHA_VERIFIED_NETWORK.reportedSlowChargers}
            </span>
            <span className="text-[11px] text-telemetry-muted block">Statewide split</span>
          </div>
          <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="font-label-data text-[11px] text-telemetry-muted uppercase block">
              HEROINE-EV Verified
            </span>
            <span className="font-headline-md text-headline-md text-secondary">0</span>
            <span className="text-[11px] text-telemetry-muted block">
              Owned / operated / partner / planned
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="font-label-data text-[11px] text-telemetry-muted uppercase block">
              Live OCPP Telemetry
            </span>
            <span className="font-headline-md text-headline-md text-pure-white">Pending</span>
            <span className="text-[11px] text-telemetry-muted block">
              Uptime &amp; connectors unverified
            </span>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border mb-space-lg flex flex-col lg:flex-row gap-4 justify-between">
          <div className="flex-1 flex items-center gap-2 bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2 focus-within:border-primary">
            <Icon name="search" className="text-telemetry-muted text-[20px]" />
            <label htmlFor="district-search" className="sr-only">
              Search Odisha districts
            </label>
            <input
              id="district-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search district or city — Bhubaneswar, Cuttack, Rourkela, Sambalpur, Puri..."
              className="w-full bg-transparent text-pure-white text-sm outline-none placeholder-telemetry-muted"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by Odisha region">
            {REGIONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegion(r)}
                aria-pressed={region === r}
                className={`px-4 py-2 rounded-full font-badge-pill text-badge-pill uppercase cursor-pointer ${
                  region === r
                    ? 'bg-primary text-deep-black'
                    : 'bg-surface-container-lowest border border-surface-border text-telemetry-muted hover:text-pure-white'
                }`}
              >
                {r === 'ALL' ? 'All Odisha' : r}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
          <div className="lg:col-span-5 flex flex-col gap-3 max-h-[640px] overflow-y-auto pr-1">
            {nodes.length === 0 ? (
              <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border text-center">
                <p className="text-pure-white font-headline-sm">No districts match your search</p>
                <p className="text-xs text-telemetry-muted mt-1">
                  Try another Odisha district name or clear the region filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setRegion('ALL');
                  }}
                  className="mt-3 px-4 py-2 rounded-full border border-surface-border text-pure-white font-badge-pill text-[10px] uppercase hover:border-primary cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              nodes.map((node) => {
                const selected = node.id === activeNode.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedId(node.id)}
                    aria-pressed={selected}
                    className={`text-left p-space-md rounded-2xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-surface-dark border-primary halo-green'
                        : 'bg-surface-dark border-surface-border hover:border-outline'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-badge-pill text-[10px] text-primary uppercase">
                        {node.region} Odisha · Discovery only
                      </span>
                      <span className="font-mono text-[11px] text-telemetry-muted">
                        Count unverified
                      </span>
                    </div>
                    <h2 className="font-headline-sm text-pure-white mt-1">
                      {node.districtName}
                    </h2>
                    <p className="text-xs text-telemetry-muted mt-1">
                      {node.primaryCity} · No verified HEROINE-EV station listed
                    </p>
                    <p className="text-[11px] text-telemetry-muted mt-2">{node.countNote}</p>
                  </button>
                );
              })
            )}
          </div>

          <div className="lg:col-span-7 relative min-h-[460px] rounded-2xl overflow-hidden border border-surface-border bg-surface-dark">
            <StitchImage
              src="/images/stitch/06-background-image-fbb766cd.png"
              alt="Illustrative Odisha charging discovery background — no station pins or coordinates shown"
              className="w-full h-full object-cover opacity-50"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/55 to-deep-black/30" />

            <div className="absolute top-4 left-4 right-4 p-4 rounded-xl bg-surface-dark/95 backdrop-blur-md border border-surface-border">
              <span className="font-badge-pill text-[10px] text-secondary uppercase block">
                Honest missing-data state
              </span>
              <p className="text-xs text-telemetry-muted mt-1">
                No verified station coordinates, addresses, operators, or live bay counts exist in
                this platform yet. We do not render fabricated map pins. Verified locations will
                appear here only after documentary and telemetry confirmation.
              </p>
            </div>

            <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-surface-dark/95 backdrop-blur-md border border-surface-border flex flex-col gap-3">
              <div>
                <span className="font-badge-pill text-[10px] text-primary uppercase">
                  SELECTED DISTRICT DISCOVERY
                </span>
                <h3 className="font-headline-sm text-pure-white mt-0.5">
                  {activeNode.districtName} · {activeNode.primaryCity}
                </h3>
                <p className="text-xs text-telemetry-muted mt-1">{activeNode.countNote}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/reserve?city=${encodeURIComponent(activeNode.primaryCity.split(' / ')[0])}`}
                  className="px-4 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-[10px] uppercase"
                >
                  Enquire in {activeNode.districtName}
                </Link>
                <Link
                  href="/charging/calculator"
                  className="px-4 py-2 rounded-full border border-surface-border text-pure-white font-badge-pill text-[10px] uppercase hover:border-primary"
                >
                  Running Cost Calculator
                </Link>
                <Link
                  href="/charging/coverage"
                  className="px-4 py-2 rounded-full border border-surface-border text-pure-white font-badge-pill text-[10px] uppercase hover:border-primary"
                >
                  30-District Coverage
                </Link>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-space-lg text-[11px] font-label-data text-telemetry-muted leading-relaxed">
          {ODISHA_NETWORK_DISCLOSURE} Source:{' '}
          <a
            href={ODISHA_VERIFIED_NETWORK.reportedSourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            PIB PRID=2204635
          </a>{' '}
          (reported {ODISHA_VERIFIED_NETWORK.reportedDate}).
        </p>
      </Container>
    </div>
  );
}
