import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';

export const metadata: Metadata = {
  title: 'Ownership & After-Sales Hub',
  description:
    'Every Journey. Every Moment. Explore HEROINE-EV scheduled service booking, hyper-service centres, warranty portal, 24/7 roadside assistance, and owner support.',
};

const CARE_PILLARS = [
  {
    icon: 'build',
    badge: '6-STEP SCHEDULER',
    title: 'Book Service & Maintenance',
    desc: 'Schedule workshop diagnostics or mobile doorstep maintenance vans in minutes.',
    href: '/ownership/service/book',
    cta: 'Schedule Service',
  },
  {
    icon: 'location_on',
    badge: 'DEMO SERVICE NETWORK',
    title: 'Service Centre Locator',
    desc: 'Find authorized hyper-service hubs, battery swap bays, and diagnostic stations.',
    href: '/ownership/service-centres',
    cta: 'Find Hubs',
  },
  {
    icon: 'verified_user',
    badge: 'TERMS TO BE CONFIRMED',
    title: 'Warranty & Claims Portal',
    desc: 'Review battery, powertrain, and chassis coverage tiers or file a diagnostic claim.',
    href: '/ownership/warranty',
    cta: 'Open Warranty Portal',
  },
  {
    icon: 'sos',
    badge: 'HIGH-PRIORITY UX',
    title: 'Roadside Assistance (SOS)',
    desc: 'Rapid triage dispatch request with optional GPS coordinates and mobile swap vans.',
    href: '/ownership/roadside',
    cta: 'Emergency Dispatch',
    urgent: true,
  },
  {
    icon: 'menu_book',
    badge: 'DIGITAL RESOURCES',
    title: 'Support Centre & Manuals',
    desc: 'Search rider guides, software release notes, or submit feedback to care engineers.',
    href: '/ownership/support',
    cta: 'Browse Resources',
  },
  {
    icon: 'dashboard',
    badge: 'AURA PORTAL',
    title: 'Your Owner Telemetry Dashboard',
    desc: 'View live simulated battery SoC, remote chassis locks, and digital fleet documents.',
    href: '/account',
    cta: 'Launch Aura Portal',
  },
];

export default function OwnershipHubPage() {
  return (
    <div className="flex flex-col w-full bg-deep-black">
      <section className="relative min-h-[65vh] flex items-end border-b border-surface-border overflow-hidden">
        <StitchImage
          src="/images/bespoke/asset_pulse_s_pavilion.png"
          alt="HEROINE-EV Ownership and After-Sales Hub"
          priority
          className="absolute inset-0 w-full h-full object-cover brightness-[0.65]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/55 to-transparent" />
        <Container className="relative z-10 py-space-2xl">
          <div className="max-w-3xl">
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              Ownership &amp; Care Ecosystem
            </span>
            <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase mt-2 leading-[1.05]">
              Every Journey. Every Moment. We&apos;re Here.
            </h1>
            <p className="font-body-lg text-on-surface-variant mt-4">
              Engineered peace of mind with proactive Synapse OS diagnostics, mobile maintenance
              vans, and high-priority roadside support.
            </p>
          </div>
        </Container>
      </section>

      <section className="py-space-2xl bg-surface">
        <Container>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mb-space-xl">
            Engineered Care &amp; Support
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter">
            {CARE_PILLARS.map((p) => (
              <Link
                key={p.href}
                href={p.href}
                className={`p-space-xl rounded-2xl bg-surface-dark border flex flex-col justify-between gap-6 transition-all ${
                  p.urgent
                    ? 'border-brand-pink/60 hover:border-brand-pink'
                    : 'border-surface-border hover:border-primary'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <Icon
                      name={p.icon}
                      className={`text-[28px] ${p.urgent ? 'text-brand-pink' : 'text-primary'}`}
                    />
                    <span className="font-badge-pill text-[10px] uppercase text-telemetry-muted">
                      {p.badge}
                    </span>
                  </div>
                  <h3 className="font-headline-sm text-pure-white uppercase">{p.title}</h3>
                  <p className="text-sm text-telemetry-muted mt-2 leading-relaxed">{p.desc}</p>
                </div>
                <span
                  className={`font-badge-pill text-badge-pill uppercase flex items-center gap-1 ${
                    p.urgent ? 'text-secondary' : 'text-primary'
                  }`}
                >
                  {p.cta} <Icon name="arrow_forward" className="text-[15px]" />
                </span>
              </Link>
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}
