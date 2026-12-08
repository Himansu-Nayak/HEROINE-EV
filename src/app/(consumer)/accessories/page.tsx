'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ACCESSORIES } from '@/data/ecosystem';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import type { AccessoryItem } from '@/types';

const CATEGORIES = [
  { id: 'all', label: 'All Accessories' },
  { id: 'charging', label: 'Charging Hardware' },
  { id: 'safety', label: 'Safety Accessories' },
  { id: 'touring', label: 'Storage' },
  { id: 'connectivity', label: 'Technology' },
  { id: 'ergonomics', label: 'Comfort' },
];

export default function AccessoriesPage() {
  const [cat, setCat] = useState('all');
  const [selectedModule, setSelectedModule] = useState<AccessoryItem | null>(null);
  const [shortlist, setShortlist] = useState<string[]>([]);

  const items = ACCESSORIES.filter((a) => cat === 'all' || a.category === cat);

  const toggleShortlist = (id: string) => {
    setShortlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="flex flex-col w-full bg-deep-black">
      <section className="relative py-space-2xl border-b border-surface-border overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <StitchImage
            src="/images/stitch/16-sleek-matte-black-and-brushed-alumin-49b0a786.jpg"
            alt="HEROINE-EV Modular Accessories Ecosystem"
            priority
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/75 to-deep-black/50" />
        </div>
        <Container className="relative z-10">
          <div className="max-w-3xl">
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              MODULAR ECOSYSTEM // GEN 3 · SYS_ACC_2025
            </span>
            <h1 className="font-display-hero text-[2.5rem] md:text-display-hero text-pure-white uppercase mt-2">
              Engineered for Every Journey
            </h1>
            <p className="font-body-lg text-on-surface-variant mt-3">
              Modular riding gear, high-voltage charging hardware, and aerodynamic storage systems
              precision-built for the HEROINE-EV architecture.
            </p>
            <div className="flex flex-wrap gap-6 mt-6 pt-6 border-t border-surface-border text-sm">
              <div>
                <span className="font-headline-sm text-primary block">IP67</span>
                <span className="font-label-data text-[11px] uppercase text-telemetry-muted">Weather Sealed</span>
              </div>
              <div>
                <span className="font-headline-sm text-pure-white block">65 MIN</span>
                <span className="font-label-data text-[11px] uppercase text-telemetry-muted">0-80% Dock Pro</span>
              </div>
              <div>
                <span className="font-headline-sm text-secondary block">QUICK</span>
                <span className="font-label-data text-[11px] uppercase text-telemetry-muted">Lock Mounts</span>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-space-2xl bg-surface">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-space-xl">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCat(c.id)}
                  className={`px-4 py-2 rounded-full font-badge-pill text-badge-pill uppercase transition-all cursor-pointer ${
                    cat === c.id
                      ? 'bg-primary text-deep-black'
                      : 'bg-surface-dark border border-surface-border text-telemetry-muted hover:text-pure-white'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-label-data text-label-data uppercase text-primary">
                {items.length} MODULES ACTIVE · {shortlist.length} SHORTLISTED
              </span>
              <Link
                href={
                  shortlist.length > 0
                    ? `/vehicles/configure?acc=${shortlist.join(',')}`
                    : '/vehicles/configure'
                }
                className="kml-cta-torque px-4 py-2 rounded-full bg-secondary-container text-pure-white font-badge-pill text-[11px] uppercase hover:bg-brand-pink"
              >
                Open in Configurator
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter">
            {items.map((item) => {
              const inList = shortlist.includes(item.id);
              return (
                <article
                  key={item.id}
                  className="rounded-2xl bg-surface-dark border border-surface-border overflow-hidden flex flex-col justify-between hover:border-primary/50 transition-all"
                >
                  <div>
                    <div className="h-56 bg-surface-container-lowest overflow-hidden relative">
                      <StitchImage src={item.image} alt={item.alt} className="w-full h-full object-cover" />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-surface-dark/90 border border-surface-border font-badge-pill text-[10px] text-primary uppercase">
                        {item.badge}
                      </span>
                    </div>
                    <div className="p-space-lg">
                      <h2 className="font-headline-sm text-pure-white uppercase">{item.name}</h2>
                      <p className="text-sm text-telemetry-muted mt-2">{item.description}</p>
                      <div className="mt-4 pt-3 border-t border-surface-border space-y-1 text-xs">
                        <div className="flex justify-between gap-2">
                          <span className="text-telemetry-muted uppercase">Compatible Model</span>
                          <span className="text-on-surface text-right">{item.compatibility}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-telemetry-muted uppercase">MSRP</span>
                          <span className="text-secondary font-bold">{item.priceFormatted}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-space-lg pt-0 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedModule(item)}
                      className="flex-1 py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest cursor-pointer hover:bg-primary-fixed"
                    >
                      View Details
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleShortlist(item.id)}
                      aria-pressed={inList}
                      className={`px-4 py-2.5 rounded-full border font-badge-pill text-badge-pill uppercase cursor-pointer transition-all ${
                        inList
                          ? 'border-brand-pink bg-secondary-container text-pure-white'
                          : 'border-surface-border text-pure-white hover:border-primary'
                      }`}
                    >
                      {inList ? 'Saved' : 'Shortlist'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-space-2xl p-space-xl rounded-2xl bg-surface-dark border border-surface-border flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <span className="font-badge-pill text-badge-pill text-primary uppercase">
                Compatibility &amp; Concierge
              </span>
              <h2 className="font-headline-md text-pure-white uppercase mt-1">
                Need help choosing?
              </h2>
              <p className="text-telemetry-muted mt-1 max-w-2xl">
                Our telemetry specialists and certified experience hubs can verify chassis fitment,
                charging installation requirements, and modular touring setups for your HEROINE-EV.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/dealers"
                className="px-5 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase inline-flex items-center gap-2"
              >
                <Icon name="location_on" className="text-[16px]" /> Dealer Locator
              </Link>
              <Link
                href="/ownership/support"
                className="px-5 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase inline-flex items-center gap-2 hover:border-primary"
              >
                <Icon name="support_agent" className="text-[16px]" /> Owner Support
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Module Details Modal */}
      {selectedModule && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedModule.name}
          className="fixed inset-0 z-50 bg-deep-black/85 backdrop-blur-lg flex items-center justify-center p-4"
          onClick={() => setSelectedModule(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-surface-dark border border-surface-border overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-56 bg-surface-container-lowest relative">
              <StitchImage src={selectedModule.image} alt={selectedModule.alt} className="w-full h-full object-cover" />
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSelectedModule(null)}
                className="absolute top-3 right-3 p-2 rounded-full bg-deep-black/80 text-pure-white hover:text-primary cursor-pointer"
              >
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>
            <div className="p-space-lg space-y-4">
              <span className="font-badge-pill text-badge-pill text-primary uppercase">
                {selectedModule.badge}
              </span>
              <h3 className="font-headline-md text-pure-white uppercase">{selectedModule.name}</h3>
              <p className="text-sm text-on-surface-variant">{selectedModule.description}</p>
              <ul className="grid grid-cols-2 gap-2 pt-2">
                {selectedModule.specs.map((sp) => (
                  <li
                    key={sp}
                    className="p-2.5 rounded-lg bg-surface-container-lowest border border-surface-border text-xs font-label-data text-pure-white"
                  >
                    {sp}
                  </li>
                ))}
              </ul>
              <div className="pt-2 flex justify-between items-center border-t border-surface-border">
                <span className="text-xs text-secondary font-label-data uppercase">
                  {selectedModule.priceFormatted}
                </span>
                <Link
                  href="/dealers"
                  className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
                >
                  Check Studio Availability
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
