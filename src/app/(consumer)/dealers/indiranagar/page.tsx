import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { VEHICLES } from '@/data/vehicles';
import { EXPERIENCE_STUDIOS } from '@/data/ecosystem';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';

export const metadata: Metadata = {
  title: 'HEROINE Studio Indiranagar Flagship',
  description:
    'Visit the Indiranagar Flagship Experience Studio (Demo Location) for Pulse S, Apex GT, and Veloce Urban test rides and 90-second SuperGrid swaps.',
};

export default function IndiranagarStudioPage() {
  const studio = EXPERIENCE_STUDIOS[0];

  return (
    <div className="flex flex-col w-full bg-deep-black">
      {/* Flagship Hero */}
      <section className="relative min-h-[65vh] flex items-end border-b border-surface-border overflow-hidden">
        <StitchImage
          src="/images/stitch/26-heroine-pulse-s-futuristic-matte-bla-1e61221a.jpg"
          alt="HEROINE Studio Indiranagar Flagship"
          priority
          className="absolute inset-0 w-full h-full object-cover brightness-[0.68]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/50 to-transparent" />
        <Container className="relative z-10 py-space-2xl">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-primary font-badge-pill text-badge-pill uppercase tracking-widest mb-3">
            Flagship Studio Profile · Demo Location
          </span>
          <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase leading-tight">
            {studio.name} Flagship
          </h1>
          <p className="font-body-lg text-on-surface-variant mt-3 max-w-2xl">
            {studio.address} · Open {studio.hours}
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link
              href="/test-ride/book?studio=indiranagar"
              className="px-6 py-3 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-brand-pink"
            >
              Reserve Studio Trial
            </Link>
            <Link
              href="/dealers"
              className="px-6 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:border-primary"
            >
              All Experience Hubs
            </Link>
          </div>
        </Container>
      </section>

      {/* In-Studio Available Fleet */}
      <section className="py-space-2xl bg-surface border-b border-surface-border">
        <Container>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mb-space-xl">
            In-Studio Available Fleet
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            {[
              {
                v: VEHICLES[0],
                img: '/images/stitch/26-heroine-pulse-s-futuristic-matte-bla-1e61221a.jpg',
                units: '3 Trial Chassis Ready',
              },
              {
                v: VEHICLES[1],
                img: '/images/stitch/27-heroine-apex-gt-aggressive-hyper-ele-3b2c83d5.jpg',
                units: '2 Trial Chassis Ready',
              },
              {
                v: VEHICLES[2],
                img: '/images/stitch/28-heroine-veloce-urban-ultra-sleek-lig-518e9700.jpg',
                units: '2 Trial Chassis Ready',
              },
            ].map(({ v, img, units }) => (
              <div key={v.id} className="rounded-2xl bg-surface-dark border border-surface-border overflow-hidden">
                <div className="h-48 bg-surface-container-lowest">
                  <StitchImage src={img} alt={v.alt} className="w-full h-full object-cover" />
                </div>
                <div className="p-space-lg">
                  <span className="font-badge-pill text-[10px] text-primary uppercase">{units}</span>
                  <h3 className="font-headline-md text-pure-white uppercase mt-1">{v.name}</h3>
                  <p className="text-xs text-telemetry-muted mt-2">{v.description}</p>
                  <Link
                    href={`/test-ride/book?model=${v.id}&studio=indiranagar`}
                    className="mt-4 inline-flex items-center gap-1 text-xs font-label-data uppercase text-primary hover:underline"
                  >
                    Book {v.name} Here →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Hub Amenities & Timings */}
      <section className="py-space-2xl bg-deep-black">
        <Container className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
          <div className="p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-4">
            <h2 className="font-headline-md text-pure-white uppercase">
              Hub Amenities &amp; Certified Services
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { icon: 'battery_charging_full', title: '8-Bay SuperGrid Vault', desc: '90-second automated dual-cell swap bay.' },
                { icon: 'build', title: 'Master Service Lounge', desc: 'Live telemetry diagnostics & firmware bench.' },
                { icon: 'local_cafe', title: 'Espresso & Telemetry Bar', desc: 'High-speed Wi-Fi & rider gear fitting.' },
                { icon: 'home_repair_service', title: 'Home Dock Demo Wall', desc: 'Live 3.3 kW domestic wallbox setup preview.' },
              ].map((item) => (
                <div key={item.title} className="p-4 rounded-xl bg-surface-container-lowest border border-surface-border">
                  <Icon name={item.icon} className="text-primary text-[22px]" />
                  <h3 className="font-headline-sm text-pure-white mt-2 text-sm">{item.title}</h3>
                  <p className="text-xs text-telemetry-muted mt-1">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-space-xl rounded-2xl bg-surface-dark border border-surface-border flex flex-col justify-between gap-6">
            <div>
              <h2 className="font-headline-md text-pure-white uppercase">
                Operating Timings &amp; Staff
              </h2>
              <p className="text-telemetry-muted text-sm mt-2">
                Monday – Sunday: {studio.hours}. Dedicated EV powertrain specialists and test-ride
                marshals on duty throughout operating hours.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-surface-container-lowest border border-surface-border">
              <span className="font-badge-pill text-[10px] text-secondary uppercase">
                Direct Test Ride Slot Reservation
              </span>
              <p className="text-sm text-pure-white mt-1">
                Ready to experience the Pulse S on 100 Feet Road? Lock your 45-minute dynamic trial
                slot online.
              </p>
            </div>
            <Link
              href="/test-ride/book?studio=indiranagar"
              className="py-3.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest text-center hover:bg-primary-fixed"
            >
              Launch Indiranagar Slot Selector
            </Link>
          </div>
        </Container>
      </section>
    </div>
  );
}
