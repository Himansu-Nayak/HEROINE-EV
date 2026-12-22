import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import { CockpitMockupCard, HomeFaqAccordion } from '@/components/sections/HomeInteractiveSections';
import { EnergyPath } from '@/components/motion/EnergyPath';
import { KineticReveal } from '@/components/motion/KineticReveal';

export const metadata: Metadata = {
  title: 'Connected Technology & HEROINE OS — Roadmap Preview',
  description:
    'Explore the planned HEROINE OS connected platform for HEROINE-EV: Phone-as-Key, over-the-air updates, diagnostic previews and a data-sovereignty charter. Feature availability and timelines are to be confirmed.',
  alternates: { canonical: '/technology' },
};

export default function TechnologyPage() {
  return (
    <div className="flex flex-col w-full bg-deep-black">
      {/* Hero */}
      <section className="relative min-h-[75vh] flex items-end border-b border-surface-border overflow-hidden">
        <StitchImage
          src="/images/stitch/44-heroine-ev-futuristic-electric-perfo-ac530308.jpg"
          alt="HEROINE-EV Connected Telemetry Scooter"
          priority
          className="absolute inset-0 w-full h-full object-cover brightness-[0.65]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/55 to-transparent" />
        <Container className="relative z-10 py-space-2xl">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-container/30 border border-secondary/40 text-secondary font-badge-pill text-badge-pill uppercase tracking-widest mb-4">
              HEROINE OS // Connected Platform Roadmap
            </span>
            <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase leading-[1.05]">
              Your Ride. Your World. Connected.
            </h1>
            <p className="font-body-lg text-on-surface-variant mt-4">
              The HEROINE OS connected platform is being designed around Phone-as-Key access,
              over-the-air updates, diagnostic transparency and rider-owned data. Features shown
              here are planned and remain subject to final confirmation.
            </p>
          </div>
        </Container>
      </section>

      {/* Planned Connected Features + Interactive App Mockup */}
      <section id="ota" className="py-space-2xl bg-surface border-b border-surface-border">
        <Container className="grid grid-cols-1 lg:grid-cols-12 gap-space-2xl items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              HEROINE OS Core Architecture
            </span>
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
              A Connected Machine, Built Transparently
            </h2>
            <p className="text-telemetry-muted">
              Connected vehicle features are developed alongside the published HyperDrive™
              powertrain and battery architecture. No live telemetry, remote-control or over-the-air
              capability is claimed today; each capability will be announced only after validation.
            </p>
            <div id="nfc" className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {[
                {
                  icon: 'key_vertical',
                  title: 'Phone-as-Key & NFC (Planned)',
                  desc: 'Proximity unlock and tap-to-start are planned capabilities; supported devices and availability are to be confirmed.',
                },
                {
                  icon: 'radar',
                  title: 'Guardian Sentry (Planned)',
                  desc: 'Tamper alerts and remote immobilisation are planned features, subject to validation and owner consent controls.',
                },
                {
                  icon: 'system_update',
                  title: 'OTA Updates (Planned)',
                  desc: 'Over-the-air update capability is on the roadmap. Update scope and rollout timing are to be confirmed.',
                },
                {
                  icon: 'analytics',
                  title: 'Battery Diagnostics (Planned)',
                  desc: 'Battery health summaries are planned for the owner portal; no live BMS feed is connected in this prototype.',
                },
              ].map((feat) => (
                <div key={feat.title} className="p-4 rounded-xl bg-surface-dark border border-surface-border">
                  <Icon name={feat.icon} className="text-primary text-[22px]" />
                  <h3 className="font-headline-sm text-sm text-pure-white mt-2">{feat.title}</h3>
                  <p className="text-xs text-telemetry-muted mt-1">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <CockpitMockupCard />
          </div>
        </Container>
        <Container className="mt-space-xl">
          <KineticReveal family="precision">
            <EnergyPath mode="charge" />
          </KineticReveal>
        </Container>
      </section>

      {/* Data Sovereignty Matrix */}
      <section className="py-space-2xl bg-deep-black border-b border-surface-border">
        <Container>
          <div className="max-w-3xl mb-space-xl">
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              Data Sovereignty Principles
            </span>
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
              Your Data Belongs to You. Period.
            </h2>
            <p className="text-telemetry-muted mt-2">
              These are design commitments for the planned connected platform, not claims of
              currently deployed telematics. No rider location data is collected by this website.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            {[
              {
                title: 'Anonymised Health Sync (Planned)',
                desc: 'Future diagnostic uploads are designed to strip location coordinates before leaving the vehicle.',
              },
              {
                title: 'Local Hardware Pairing (Planned)',
                desc: 'Phone-as-Key pairing is intended to bind to the rider device with locally stored credentials.',
              },
              {
                title: 'One-Tap Telemetry Pause (Planned)',
                desc: 'The owner portal is intended to include a control to pause optional non-safety telemetry.',
              },
            ].map((item) => (
              <div key={item.title} className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border">
                <Icon name="shield_lock" className="text-primary text-[26px]" />
                <h3 className="font-headline-sm text-pure-white mt-3">{item.title}</h3>
                <p className="text-sm text-telemetry-muted mt-2">{item.desc}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Tech FAQ */}
      <section className="py-space-2xl bg-surface">
        <Container className="max-w-4xl">
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase text-center mb-space-xl">
            Connected Technology FAQ
          </h2>
          <HomeFaqAccordion />
          <div className="mt-space-xl text-center">
            <Link
              href="/account"
              className="inline-flex px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
            >
              Preview HEROINE Owner Portal
            </Link>
          </div>
        </Container>
      </section>
    </div>
  );
}
