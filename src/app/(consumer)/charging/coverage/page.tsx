'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ODISHA_DISTRICTS, type OdishaDistrictRecord } from '@/data/odisha';
import { ODISHA_NETWORK_DISCLOSURE, ODISHA_VERIFIED_NETWORK } from '@/data/odisha-network';
import { Container } from '@/components/ui/Container';

export default function OdishaCoveragePage() {
  const [region, setRegion] = useState<'ALL' | OdishaDistrictRecord['region']>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ODISHA_DISTRICTS.filter((d) => {
      if (region !== 'ALL' && d.region !== region) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.primaryCity.toLowerCase().includes(q) ||
        d.pinPrefixes.some((p) => p.includes(q))
      );
    });
  }, [region, query]);

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container>
        <div className="max-w-3xl mb-space-xl">
          <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
            STATEWIDE DIGITAL COVERAGE // 30 OFFICIAL DISTRICTS
          </span>
          <h1 className="font-display-hero text-[2rem] md:text-display-hero text-pure-white uppercase mt-1 leading-[1.05]">
            Odisha 30-District Service Matrix
          </h1>
          <p className="font-body-md text-telemetry-muted mt-2">
            Online enquiries, reservations, test-ride requests, service requests, and warranty
            claims are available across all 30 districts of Odisha. Physical dealer, studio, and
            service-centre addresses are shown only once verified. HEROINE-EV currently has{' '}
            {ODISHA_VERIFIED_NETWORK.districtsWithVerifiedPhysicalPresence} districts with verified
            physical presence.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-space-lg">
          <div className="p-4 rounded-xl bg-surface-dark border border-surface-border">
            <span className="font-label-data text-[11px] text-telemetry-muted uppercase block">
              Reported Statewide Stations
            </span>
            <span className="font-headline-md text-pure-white">
              {ODISHA_VERIFIED_NETWORK.reportedStatewideInstalledStations}
            </span>
            <span className="text-[11px] text-telemetry-muted block">
              PIB PRID=2204635 · {ODISHA_VERIFIED_NETWORK.reportedDate}
            </span>
          </div>
          <div className="p-4 rounded-xl bg-surface-dark border border-surface-border">
            <span className="font-label-data text-[11px] text-telemetry-muted uppercase block">
              HEROINE-EV Verified Stations
            </span>
            <span className="font-headline-md text-secondary">
              {ODISHA_VERIFIED_NETWORK.heroineEvOwnedVerified}
            </span>
            <span className="text-[11px] text-telemetry-muted block">
              Pending documentary &amp; telemetry evidence
            </span>
          </div>
          <div className="p-4 rounded-xl bg-surface-dark border border-surface-border">
            <span className="font-label-data text-[11px] text-telemetry-muted uppercase block">
              Digital Service Districts
            </span>
            <span className="font-headline-md text-primary">
              {ODISHA_VERIFIED_NETWORK.districtsWithDigitalServiceCoverage}
            </span>
            <span className="text-[11px] text-telemetry-muted block">All Odisha districts</span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3 justify-between mb-space-lg">
          <div className="flex flex-wrap gap-2">
            {(['ALL', 'Coastal', 'Central', 'Northern', 'Southern', 'Western'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegion(r)}
                className={`px-3.5 py-1.5 rounded-full font-badge-pill text-xs uppercase cursor-pointer ${
                  region === r
                    ? 'bg-primary text-deep-black font-bold'
                    : 'bg-surface-dark border border-surface-border text-telemetry-muted hover:text-pure-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search district, city, or PIN prefix..."
            aria-label="Search Odisha districts"
            className="px-4 py-2 rounded-full bg-surface-dark border border-surface-border text-sm text-pure-white outline-none focus:border-primary w-full md:w-72"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((d) => (
            <div
              key={d.id}
              className="p-4 rounded-xl bg-surface-dark border border-surface-border flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-headline-sm text-base text-pure-white uppercase">
                    {d.name}
                  </span>
                  <span className="font-mono text-xs text-primary">{d.odiaName}</span>
                </div>
                <p className="text-xs text-telemetry-muted mt-0.5">
                  {d.primaryCity} · {d.region} Odisha · PIN {d.pinPrefixes.join('/')}xxx
                </p>
              </div>
              <div className="space-y-1 text-[11px] font-mono">
                <div className="text-primary">✓ {d.digitalServiceStatus}</div>
                <div className="text-telemetry-muted">Physical: {d.physicalCoverageStatus}</div>
              </div>
              <Link
                href={`/reserve?city=${encodeURIComponent(d.primaryCity.split(' / ')[0])}`}
                className="text-xs font-badge-pill uppercase text-secondary hover:underline"
              >
                Enquire / Hold Allocation →
              </Link>
            </div>
          ))}
        </div>
        <p className="mt-space-lg text-[11px] font-label-data text-telemetry-muted leading-relaxed">
          {ODISHA_NETWORK_DISCLOSURE}
        </p>
      </Container>
    </div>
  );
}
