import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import { VEHICLES } from '@/data/vehicles';

export const metadata: Metadata = {
  title: 'Odisha Mobility Ecosystem & Experience Tour',
  description:
    'Odisha. Powered by Electric. Explore HEROINE-EV vehicles, charging discovery across all 30 districts, and source-qualified statewide station reporting.',
  alternates: { canonical: '/menu' },
};

export default function MenuExperiencePage() {
  return (
    <div className="flex flex-col w-full">
      {/* Editorial Flagship Banner */}
      <section className="relative w-full min-h-[75vh] flex items-end overflow-hidden border-b border-surface-border">
        <StitchImage
          src="/images/bespoke/asset_pulse_s_studio.png"
          alt="HEROINE Pulse S Flagship Studio"
          priority
          className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.68]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/50 to-transparent" />
        <Container className="relative z-10 py-space-2xl">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-primary font-badge-pill text-badge-pill uppercase tracking-widest mb-4">
            Odisha Mobility Ecosystem // 2026
          </span>
          <h1 className="font-display-hero text-[2.5rem] md:text-display-hero uppercase text-pure-white leading-[1.05] max-w-4xl">
            MOVE BEYOND ORDINARY.{' '}
            <span className="text-primary">THE ALL-ELECTRIC PULSE S.</span>
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl mt-4">
            Architectural minimalism meets high-voltage telemetry across every touchpoint of the
            HEROINE-EV mobility platform.
          </p>
          <div className="flex flex-wrap gap-space-md mt-space-lg">
            <Link
              href="/vehicles"
              className="px-space-xl py-3.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-primary-fixed transition-all"
            >
              Explore Model Lineup
            </Link>
            <Link
              href="/test-ride/book"
              className="px-space-xl py-3.5 rounded-full border border-brand-pink text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-brand-pink transition-all"
            >
              Book Test Ride
            </Link>
          </div>
        </Container>
      </section>

      {/* Bespoke Electric Mobility */}
      <section className="py-space-2xl bg-surface border-b border-surface-border">
        <Container>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-space-xl">
            <div>
              <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                01 // Model Portfolio
              </span>
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
                Bespoke Electric Mobility
              </h2>
            </div>
            <Link
              href="/vehicles/compare"
              className="inline-flex items-center gap-1 font-label-data text-label-data uppercase text-brand-pink hover:underline"
            >
              <span>Compare All Models</span>
              <Icon name="arrow_forward" className="text-[16px]" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            {VEHICLES.map((v) => (
              <Link
                key={v.id}
                href={v.slug === 'pulse-s' ? '/vehicles/pulse-s' : `/vehicles?model=${v.slug}`}
                className="group bg-surface-dark rounded-lg border border-surface-border hover:border-primary transition-all overflow-hidden flex flex-col"
              >
                <div className="h-56 overflow-hidden bg-surface-container-lowest">
                  <StitchImage
                    src={v.image}
                    alt={v.alt}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-space-lg flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-headline-md text-pure-white uppercase">{v.name}</h3>
                      <span className="font-label-data text-primary">{v.specs.range}</span>
                    </div>
                    <p className="text-sm text-telemetry-muted">{v.description}</p>
                  </div>
                  <div className="mt-4 pt-4 border-t border-surface-border flex items-center justify-between text-xs font-label-data uppercase text-pure-white">
                    <span>Starting {v.priceFormatted}</span>
                    <span className="text-primary flex items-center gap-1">
                      Inspect <Icon name="arrow_outward" className="text-[14px]" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* Core Tech & Odisha Network Ecosystem */}
      <section className="py-space-2xl bg-deep-black border-b border-surface-border">
        <Container className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
          <div className="p-space-xl rounded-xl bg-surface-dark border border-surface-border flex flex-col justify-between gap-6">
            <div>
              <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
                02 // Core Technology Architecture
              </span>
              <h2 className="font-headline-md text-pure-white uppercase mt-2">
                HyperDrive™ &amp; HEROINE OS
              </h2>
              <p className="text-telemetry-muted mt-2">
                Published Pulse S architecture pairs two removable HyperDrive™ packs with a
                3.94 kWh combined capacity. Connected features — Phone-as-Key NFC, alerts, and OTA
                — are on the roadmap with availability confirmed by variant.
              </p>
            </div>
            <div className="h-56 rounded-lg overflow-hidden border border-surface-border">
              <StitchImage
                src="/images/bespoke/asset_battery_cutaway.png"
                alt="HyperDrive Modular Battery Cutaway"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/technology"
                className="px-space-lg py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest"
              >
                Explore HEROINE OS
              </Link>
              <Link
                href="/academy"
                className="px-space-lg py-2.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:border-primary"
              >
                EV Academy
              </Link>
            </div>
          </div>

          <div className="p-space-xl rounded-xl bg-surface-dark border border-surface-border flex flex-col justify-between gap-6">
            <div>
              <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                03 // Odisha Charging Discovery
              </span>
              <h2 className="font-headline-md text-pure-white uppercase mt-2">
                Source-Qualified Network
              </h2>
              <p className="text-telemetry-muted mt-2">
                400+ EV stations reported statewide across Odisha (606 installed public stations
                per PIB, 16 Dec 2025), digital discovery across all 30 districts, and an
                illustrative running-cost calculator.
              </p>
            </div>
            <div className="h-56 rounded-lg overflow-hidden border border-surface-border">
              <StitchImage
                src="/images/stitch/09-from-silicon-plateau-to-nilgiri-pass-f37e515c.jpg"
                alt="Odisha electric mobility route illustration"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/charging"
                className="px-space-lg py-2.5 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest"
              >
                Charging Ecosystem
              </Link>
              <Link
                href="/charging/calculator"
                className="px-space-lg py-2.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:border-primary"
              >
                Calculate Savings
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Experience, Ownership & Stories Grid */}
      <section className="py-space-2xl bg-surface">
        <Container>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mb-space-xl">
            Your Next Journey Starts Electric.
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            {[
              {
                eyebrow: '04 // Experience in Person',
                title: 'Book a Test Ride in Odisha',
                desc: 'Submit a dynamic trial request with your preferred Odisha city and time window.',
                href: '/test-ride',
                cta: 'Explore Test Rides',
              },
              {
                eyebrow: '05 // Ownership & Care Assurance',
                title: 'Service, Warranty & Roadside Requests',
                desc: 'Submit a service request, file a warranty claim, or raise a roadside assistance request.',
                href: '/ownership',
                cta: 'Ownership Hub',
              },
              {
                eyebrow: '06 // Editorial & Stories',
                title: 'Newsroom, About & Careers in Odisha',
                desc: 'Read network verification notes, company updates, and open Odisha roles.',
                href: '/newsroom',
                cta: 'Open Newsroom',
              },
            ].map((block) => (
              <Link
                key={block.href}
                href={block.href}
                className="p-space-lg rounded-lg bg-surface-dark border border-surface-border hover:border-primary transition-all flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                    {block.eyebrow}
                  </span>
                  <h3 className="font-headline-sm text-pure-white uppercase mt-2">{block.title}</h3>
                  <p className="text-sm text-telemetry-muted mt-2">{block.desc}</p>
                </div>
                <span className="font-label-data text-label-data uppercase text-primary flex items-center gap-1">
                  {block.cta} <Icon name="arrow_forward" className="text-[15px]" />
                </span>
              </Link>
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}
