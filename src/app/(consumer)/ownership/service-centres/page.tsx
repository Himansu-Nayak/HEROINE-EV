'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { SERVICE_CENTRES } from '@/data/ecosystem';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';

export default function ServiceCentresLocatorPage() {
  const [city, setCity] = useState('All');
  const [selectedId, setSelectedId] = useState(SERVICE_CENTRES[0].id);

  const items = SERVICE_CENTRES.filter((s) => city === 'All' || s.city === city);
  const active = items.find((s) => s.id === selectedId) || items[0] || SERVICE_CENTRES[0];

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-space-xl">
          <div>
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              ODISHA SERVICE COVERAGE // VERIFIED CENTRES PENDING
            </span>
            <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase mt-1">
              Odisha Service Centre Locator
            </h1>
            <p className="text-telemetry-muted mt-2">
              Digital service requests are open across all 30 Odisha districts. Physical service-centre addresses are published only upon verification.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {['All', 'Bhubaneswar', 'Cuttack', 'Rourkela', 'Sambalpur'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCity(c)}
                className={`px-4 py-2 rounded-full font-badge-pill text-badge-pill uppercase cursor-pointer ${
                  city === c
                    ? 'bg-primary text-deep-black'
                    : 'bg-surface-dark border border-surface-border text-telemetry-muted'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
          <div className="lg:col-span-5 space-y-3">
            {items.map((centre) => (
              <div
                key={centre.id}
                className={`p-space-lg rounded-2xl border transition-all ${
                  centre.id === active.id
                    ? 'bg-surface-dark border-primary halo-green'
                    : 'bg-surface-dark border-surface-border hover:border-outline'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-badge-pill text-[10px] text-secondary uppercase">
                    VERIFICATION PENDING // NOT A PHYSICAL CENTRE
                  </span>
                  <span className="text-xs text-telemetry-muted font-mono">
                    {centre.bayCount} Verified Bays
                  </span>
                </div>
                <h2 className="font-headline-sm text-pure-white mt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedId(centre.id)}
                    aria-pressed={centre.id === active.id}
                    className="inline-flex min-h-[44px] items-center text-left hover:text-primary cursor-pointer"
                  >
                    {centre.name}
                  </button>
                </h2>
                <p className="text-xs text-telemetry-muted mt-1">{centre.address}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-surface-border text-xs">
                  <span className="text-primary">Next Slot: {centre.nextSlot}</span>
                  <Link
                    href="/ownership/service/book"
                    className="inline-flex min-h-[44px] items-center px-2 -mr-2 font-badge-pill uppercase text-pure-white hover:text-primary"
                  >
                    Book Service →
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7 relative min-h-[420px] rounded-2xl overflow-hidden border border-surface-border bg-surface-dark">
            <StitchImage
              src="/images/stitch/40-sleek-matte-black-futuristic-electri-f018d5ae.jpg"
              alt="Interactive Service Network Vector Grid"
              className="w-full h-full object-cover opacity-60"
            />
            <div className="absolute bottom-4 left-4 right-4 p-5 rounded-xl bg-surface-dark/95 backdrop-blur-md border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="font-badge-pill text-[10px] text-primary uppercase">
                  Selected Enquiry Desk · Physical Centre Verification Pending
                </span>
                <h3 className="font-headline-sm text-pure-white">{active.name}</h3>
                <p className="text-xs text-telemetry-muted">{active.address}</p>
              </div>
              <Link
                href="/ownership/service/book"
                className="px-5 py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase shrink-0 inline-flex items-center gap-1"
              >
                <span>Book Service</span>
                <Icon name="arrow_forward" className="text-[16px]" />
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
