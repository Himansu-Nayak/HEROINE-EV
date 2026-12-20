import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { StitchImage } from '@/components/ui/StitchImage';

export const metadata: Metadata = {
  title: 'About HEROINE-EV & Vision Ecosystem',
  description:
    'Moving the Future Forward. Explore HEROINE-EV operating tenets, modular battery and manufacturing vision, and Odisha-wide electric mobility plans.',
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return (
    <div className="flex flex-col w-full bg-deep-black">
      <section className="relative min-h-[65vh] flex items-end border-b border-surface-border overflow-hidden">
        <StitchImage
          src="/images/stitch/45-background-image-45b01c37.jpg"
          alt="HEROINE-EV Corporate Vision and Engineering Facility"
          priority
          className="absolute inset-0 w-full h-full object-cover brightness-[0.58]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/55 to-transparent" />
        <Container className="relative z-10 py-space-2xl">
          <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
            Corporate &amp; Vision Ecosystem
          </span>
          <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase mt-2 max-w-4xl leading-[1.05]">
            Moving the Future Forward.
          </h1>
          <p className="font-body-lg text-on-surface-variant max-w-2xl mt-4">
            HEROINE-EV exists to reduce range and charging anxiety through modular battery
            architecture, purposeful industrial design, and electric performance engineered for
            Indian roads.
          </p>
        </Container>
      </section>

      {/* Operating Tenets */}
      <section className="py-space-2xl bg-surface border-b border-surface-border">
        <Container>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mb-space-xl">
            Core Operating Tenets.
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            {[
              {
                num: '01',
                title: 'Zero Combustion Compromise',
                desc: 'Electric drivetrains must surpass petrol benchmarks in acceleration, packaging, and uptime.',
              },
              {
                num: '02',
                title: 'Decentralized Energy Freedom',
                desc: 'Removable HyperDrive™ modules are designed to decouple EV ownership from fixed home charging constraints (pack specifications pending final confirmation).',
              },
              {
                num: '03',
                title: 'Radical Telemetry Transparency',
                desc: 'No inflated claims—real-world modes, verifiable thermal engineering, and rider-owned data.',
              },
            ].map((t) => (
              <div key={t.num} className="p-space-xl rounded-2xl bg-surface-dark border border-surface-border">
                <span className="font-mono text-xs text-primary">{`${t.num} // TENET`}</span>
                <h3 className="font-headline-sm text-pure-white uppercase mt-2">{t.title}</h3>
                <p className="text-sm text-telemetry-muted mt-2 leading-relaxed">{t.desc}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Mega-Facility Blueprint & Leadership */}
      <section className="py-space-2xl bg-deep-black">
        <Container className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
              Manufacturing &amp; Governance
            </span>
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
              Mega-Facility Blueprint.
            </h2>
            <p className="text-telemetry-muted">
              Automated chassis assembly, cleanroom battery pack encapsulation, and closed-loop
              hydro-testing bays engineered for precision repeatability.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/careers"
                className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
              >
                Explore Open Roles
              </Link>
              <Link
                href="/newsroom"
                className="px-6 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary"
              >
                Read Press Dispatches
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="h-52 rounded-2xl overflow-hidden border border-surface-border">
              <StitchImage
                src="/images/stitch/48-background-image-efd33d60.jpg"
                alt="HEROINE Mega-Facility Assembly Line"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="h-52 rounded-2xl overflow-hidden border border-surface-border">
              <StitchImage
                src="/images/stitch/49-background-image-c180ee34.jpg"
                alt="HEROINE Powertrain Validation Lab"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
