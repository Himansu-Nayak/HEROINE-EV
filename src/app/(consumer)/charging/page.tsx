import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import { HomeFaqAccordion, SavingsTeaserSection } from '@/components/sections/HomeInteractiveSections';
import { EnergyPath } from '@/components/motion/EnergyPath';
import { KineticReveal } from '@/components/motion/KineticReveal';

export const metadata: Metadata = {
  title: 'Charging Ecosystem & Decentralized Power',
  description:
    'Power Your Journey. Home Dock Pro 65-minute charging, SuperGrid™ 90-second automated battery swaps, and dual HyperDrive™ architecture.',
};

export default function ChargingPage() {
  return (
    <div className="flex flex-col w-full bg-deep-black">
      {/* Hero */}
      <section className="relative min-h-[75vh] flex items-end border-b border-surface-border overflow-hidden">
        <StitchImage
          src="/images/bespoke/asset_battery_cutaway.png"
          alt="HEROINE HyperDrive Modular Battery Pack"
          priority
          className="absolute inset-0 w-full h-full object-cover brightness-[0.65]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/55 to-transparent" />
        <Container className="relative z-10 py-space-2xl">
          <div className="max-w-4xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-primary font-badge-pill text-badge-pill uppercase tracking-widest mb-4">
              Decentralized Energy Architecture
            </span>
            <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase leading-[1.05]">
              POWER YOUR JOURNEY.
              <br />
              <span className="text-primary">CHARGING SHOULD FEEL EFFORTLESS.</span>
            </h1>
            <p className="font-body-lg text-on-surface-variant max-w-2xl mt-4">
              Unplug the range myth. Charge at home from any 15A domestic socket, dock indoors via
              Home Dock Pro, or swap dual cells at a SuperGrid™ vault in 90 seconds.
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <Link
                href="/charging/locator"
                className="px-space-xl py-3.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-primary-fixed"
              >
                Explore SuperGrid Map
              </Link>
              <Link
                href="/charging/calculator"
                className="px-space-xl py-3.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:border-primary"
              >
                Launch Cost Simulator
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Charging Tailored to Your Life */}
      <section id="home-dock" className="py-space-2xl bg-surface border-b border-surface-border">
        <Container>
          <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
            Three Power Modes
          </span>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1 mb-space-xl">
            CHARGING TAILORED TO YOUR LIFE.
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            {[
              {
                icon: 'home',
                badge: 'HOME DOCK PRO · 65 MIN 0-80%',
                title: 'Living Room Smart Dock',
                desc: 'Slide each 8.2 kg HyperDrive™ module out and dock indoors on any standard 15A domestic socket with zero basement rewiring.',
              },
              {
                icon: 'autorenew',
                badge: 'SUPERGRID™ VAULT · 90 SECONDS',
                title: 'Robotic Battery Swap',
                desc: 'Pull into a SuperGrid™ hub, tap your NFC helmet or phone, and exchange depleted cells for freshly balanced 100% packs.',
              },
              {
                icon: 'bolt',
                badge: 'ONBOARD PORT · 120KW CORRIDOR',
                title: 'Direct Chassis & DC Fast',
                desc: 'Plug directly into the scooter chassis port overnight or top up at public Type-2 / DC hubs across 48 metropolitan corridors.',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border flex flex-col gap-3"
              >
                <Icon name={card.icon} className="text-primary text-[28px]" />
                <span className="font-badge-pill text-[10px] text-secondary uppercase">
                  {card.badge}
                </span>
                <h3 className="font-headline-sm text-pure-white uppercase">{card.title}</h3>
                <p className="text-sm text-telemetry-muted leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Monocoque & Dual HyperDrive Cells */}
      <section className="py-space-2xl bg-deep-black border-b border-surface-border">
        <Container className="grid grid-cols-1 lg:grid-cols-12 gap-space-2xl items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
              Cell Telemetry V3.2
            </span>
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
              AEROSPACE MONOCOQUE. DUAL HYPERDRIVE™ CELLS.
            </h2>
            <p className="text-telemetry-muted">
              Every pack features cast-aluminum thermal fins, IP67 flood-proof seals, and Neural BMS
              continuous cell balancing rated for 1,500+ charge cycles.
            </p>
            <div className="flex gap-3">
              <Link
                href="/academy"
                className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
              >
                Explore EV Academy
              </Link>
              <Link
                href="/vehicles/pulse-s"
                className="px-6 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary"
              >
                Pulse S Specs
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-surface-border">
            <StitchImage
              src="/images/bespoke/asset_battery_cutaway.png"
              alt="Dissected HyperDrive battery cells"
              className="w-full h-auto object-cover"
            />
          </div>
        </Container>
        <Container className="mt-space-xl">
          <KineticReveal family="precision">
            <EnergyPath mode="charge" />
          </KineticReveal>
        </Container>
      </section>

      {/* Savings Teaser */}
      <SavingsTeaserSection />

      {/* FAQ */}
      <section className="py-space-2xl bg-surface">
        <Container className="max-w-4xl">
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase text-center mb-space-xl">
            EVERY QUESTION, SOLVED BY DESIGN.
          </h2>
          <HomeFaqAccordion />
          <div className="mt-space-2xl p-space-xl rounded-2xl bg-surface-dark border border-primary/30 text-center space-y-4">
            <h3 className="font-headline-md text-pure-white uppercase">
              READY TO EXPERIENCE ELECTRIC AUTONOMY?
            </h3>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/test-ride/book"
                className="px-6 py-3 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase"
              >
                Book Test Ride
              </Link>
              <Link
                href="/charging/locator"
                className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
              >
                Find SuperGrid Hubs
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
