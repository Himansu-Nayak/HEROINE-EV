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
  title: 'Connected Technology & Synapse OS 4.0',
  description:
    'Your Ride. Your World. Connected. Explore Synapse OS 4.0, Phone-as-Key NFC, OTA telemetry tuning, and zero-tracking data sovereignty.',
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
              Synapse OS 4.0 // Connected Telemetry
            </span>
            <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase leading-[1.05]">
              Your Ride. Your World. Connected.
            </h1>
            <p className="font-body-lg text-on-surface-variant mt-4">
              5G eSIM embedded vehicle telemetry, Phone-as-Key NFC unlocking, and zero-tracking
              rider data sovereignty.
            </p>
          </div>
        </Container>
      </section>

      {/* Living Machine + Interactive App Mockup */}
      <section id="ota" className="py-space-2xl bg-surface border-b border-surface-border">
        <Container className="grid grid-cols-1 lg:grid-cols-12 gap-space-2xl items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              Synapse Core Architecture
            </span>
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
              A Synchronized Living Machine
            </h2>
            <p className="text-telemetry-muted">
              From microsecond CAN-FD torque vectoring to over-the-air regen calibration, every
              HEROINE chassis evolves long after delivery day.
            </p>
            <div id="nfc" className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {[
                { icon: 'key_vertical', title: 'Phone-as-Key & NFC', desc: '1.5m proximity unlock and encrypted tap-to-start.' },
                { icon: 'radar', title: 'Guardian Sentry', desc: 'Gyroscope tamper alerts & remote wheel immobilization.' },
                { icon: 'system_update', title: 'OTA Drive Maps', desc: 'Wireless motor & cockpit updates with rollback safety.' },
                { icon: 'analytics', title: 'Predictive BMS', desc: 'Cell-level SOH forecasting & thermal pre-conditioning.' },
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
              Zero-Tracking Telemetry Charter
            </span>
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
              Your Data Belongs to You. Period.
            </h2>
            <p className="text-telemetry-muted mt-2">
              Location coordinates are stripped locally before aggregate battery health diagnostics
              sync to Synapse Cloud.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            {[
              {
                title: 'Anonymized Health Sync',
                desc: 'Battery thermal curves and BMS logs strip GPS coordinates prior to diagnostic upload.',
              },
              {
                title: 'Hardware Key Enclave',
                desc: 'Cryptographic pairing binds Phone-as-Key exclusively to your local NFC identity.',
              },
              {
                title: 'One-Tap Telemetry Pause',
                desc: 'Instant privacy switch inside Aura Portal pauses non-safety cloud telemetry.',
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
              Preview Aura Owner Portal
            </Link>
          </div>
        </Container>
      </section>
    </div>
  );
}
