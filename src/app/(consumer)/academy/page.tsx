'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ACADEMY_GLOSSARY } from '@/data/ecosystem';
import { Container } from '@/components/ui/Container';
import { StitchImage } from '@/components/ui/StitchImage';
import { HomeFaqAccordion } from '@/components/sections/HomeInteractiveSections';

export default function AcademyPage() {
  const [query, setQuery] = useState('');

  const filteredGlossary = ACADEMY_GLOSSARY.filter(
    (g) =>
      g.term.toLowerCase().includes(query.toLowerCase()) ||
      g.definition.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="flex flex-col w-full bg-deep-black">
      <section className="py-space-2xl bg-surface border-b border-surface-border">
        <Container className="grid grid-cols-1 lg:grid-cols-12 gap-space-2xl items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              Electric Mobility Knowledge Centre
            </span>
            <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase leading-[1.05]">
              EVERYTHING YOU NEED TO KNOW ABOUT ELECTRIC MOBILITY.
            </h1>
            <p className="font-body-lg text-telemetry-muted">
              Transparent engineering primers covering cell chemistry, regenerative braking,
              monsoon IP67 sealing, and real-world range physics.
            </p>
          </div>
          <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-surface-border">
            <StitchImage
              src="/images/stitch/35-modern-architectural-garage-and-resi-33399ae5.jpg"
              alt="Precision cutaway view of HyperDrive battery pack"
              priority
              className="w-full h-auto object-cover"
            />
          </div>
        </Container>
      </section>

      {/* Deep-Dive Research Reports */}
      <section className="py-space-2xl bg-deep-black border-b border-surface-border">
        <Container>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mb-space-xl">
            DEEP-DIVE RESEARCH REPORTS
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
            <div className="rounded-2xl bg-surface-dark border border-surface-border overflow-hidden">
              <div className="h-56 bg-surface-container-lowest">
                <StitchImage
                  src="/images/stitch/36-futuristic-digital-telemetry-dashboa-5f8bd8d7.jpg"
                  alt="Residential Home Dock wall-mounted charging installation"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-space-lg">
                <span className="font-badge-pill text-[10px] text-primary uppercase">
                  PAPER 01 // APARTMENT CHARGING
                </span>
                <h3 className="font-headline-sm text-pure-white mt-1">
                  Zero-Rewiring Domestic Wallbox Architecture
                </h3>
                <p className="text-sm text-telemetry-muted mt-2">
                  How dual 1.97 kWh removable packs eliminate basement charger permission bottlenecks
                  for multi-storey apartment riders.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-surface-dark border border-surface-border overflow-hidden">
              <div className="h-56 bg-surface-container-lowest">
                <StitchImage
                  src="/images/stitch/37-futuristic-electric-vehicle-service--498dcbdd.jpg"
                  alt="Electric motorcycle cockpit telemetry dashboard"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-space-lg">
                <span className="font-badge-pill text-[10px] text-secondary uppercase">
                  PAPER 02 // THERMAL BMS
                </span>
                <h3 className="font-headline-sm text-pure-white mt-1">
                  Dynamic Thermal Regulation Under Tropical Peak Load
                </h3>
                <p className="text-sm text-telemetry-muted mt-2">
                  Inside the Neural BMS algorithms that maintain optimal cathode stability across
                  high-ambient Indian summer corridors.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* EV Glossary Matrix */}
      <section className="py-space-2xl bg-surface border-b border-surface-border">
        <Container>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-space-xl">
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
              THE EV GLOSSARY MATRIX
            </h2>
            <input
              type="search"
              aria-label="Filter EV glossary terms"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter glossary (BMS, IP67, IDC)..."
              className="w-full md:w-72 bg-surface-dark border border-surface-border rounded-full px-4 py-2 text-sm text-pure-white outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter">
            {filteredGlossary.map((item) => (
              <div
                key={item.code}
                className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-2"
              >
                <span className="font-mono text-xs text-primary">{item.code}</span>
                <h3 className="font-headline-sm text-pure-white">{item.term}</h3>
                <p className="text-sm text-telemetry-muted leading-relaxed">{item.definition}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Academy FAQ */}
      <section className="py-space-2xl bg-deep-black">
        <Container className="max-w-4xl">
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase text-center mb-space-xl">
            FREQUENTLY ASKED QUESTIONS
          </h2>
          <HomeFaqAccordion />
          <div className="mt-space-xl text-center">
            <Link
              href="/ownership/support"
              className="inline-flex px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
            >
              Ask an Engineering Specialist
            </Link>
          </div>
        </Container>
      </section>
    </div>
  );
}
