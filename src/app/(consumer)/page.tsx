import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HERO_TELEMETRY_METRICS } from '@/data/vehicles';
import {
  ODISHA_NETWORK_BRAND,
  ODISHA_NETWORK_CLAIMS,
  ODISHA_VERIFIED_NETWORK,
} from '@/data/odisha-network';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import { TelemetryMetric } from '@/components/ui/TelemetryMetric';
import { MotionSignal } from '@/components/motion/MotionSignal';
import { EnergyPath } from '@/components/motion/EnergyPath';
import { KineticReveal } from '@/components/motion/KineticReveal';
import {
  CockpitMockupCard,
  DealerBannerSearch,
  HomeFaqAccordion,
  SavingsTeaserSection,
  VehicleLineupSection,
} from '@/components/sections/HomeInteractiveSections';

export const metadata: Metadata = {
  title: { absolute: 'ODISHA. POWERED BY ELECTRIC. | HEROINE-EV' },
  description:
    'HEROINE-EV is building an Odisha-wide electric mobility experience across all 30 districts — 400+ EV charging stations reported statewide (PIB, 16 Dec 2025), with transparent verification of network ownership and live status.',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'ODISHA. POWERED BY ELECTRIC. | HEROINE-EV',
    description:
      '400+ EV Stations. One Growing Electric Mobility Network. Explore HEROINE-EV vehicles, savings tools, and source-qualified Odisha charging discovery across all 30 districts.',
    url: '/',
  },
};

export default function HomePage() {
  const primaryClaim = ODISHA_NETWORK_CLAIMS[0];

  return (
    <div className="flex flex-col w-full">
      {/* 1. CINEMATIC HERO SECTION — ODISHA BRAND POSITIONING */}
      <section className="relative w-full min-h-[88vh] flex flex-col justify-between overflow-hidden bg-deep-black">
        {/* KML Ignition Hairline Trace & Controlled Light Sweep */}
        <div aria-hidden="true" className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] z-20 overflow-hidden">
          <div className="kml-hero-trace h-full w-full bg-gradient-to-r from-primary via-brand-pink to-transparent" />
          <div className="kml-hero-beam absolute top-0 left-0 h-full w-1/3 bg-gradient-to-r from-transparent via-pure-white to-transparent" />
        </div>

        {/* Statewide Brand Beacon */}
        <div className="relative z-10 w-full pt-space-lg">
          <Container className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-space-sm bg-surface-dark/80 backdrop-blur-md px-space-md py-1.5 rounded-full border border-surface-border">
              <MotionSignal accent="primary" size="sm" />
              <span className="font-badge-pill text-badge-pill uppercase text-pure-white tracking-widest">
                ODISHA-WIDE ELECTRIC MOBILITY
              </span>
              <span className="text-surface-border hidden sm:inline">|</span>
              <span className="font-label-data text-label-data text-primary hidden sm:inline">
                30 DISTRICTS · DIGITAL COVERAGE LIVE
              </span>
            </div>

            <div className="hidden md:flex items-center gap-space-xs text-telemetry-muted font-label-data text-label-data">
              <span>REPORTED STATEWIDE: 400+ EV STATIONS (606 INSTALLED · 165 FAST / 441 SLOW)</span>
              <span className="text-surface-border">·</span>
              <span>SOURCE: PIB PRID=2204635 · 16 DEC 2025</span>
            </div>
          </Container>
        </div>

        {/* Hero Content + Original HEROINE-EV Scooter Showcase */}
        <div className="relative z-10 w-full my-auto py-space-xl">
          <Container>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-center">
              <div className="lg:col-span-6 flex flex-col gap-space-md">
                <div className="kml-hero-stagger-1 inline-flex flex-wrap items-center gap-space-xs">
                  <span className="px-space-sm py-1 bg-secondary-container/30 text-secondary font-badge-pill text-badge-pill uppercase rounded-full border border-secondary/40">
                    Built for Odisha Roads
                  </span>
                  <span className="text-telemetry-muted font-label-data text-label-data uppercase tracking-widest">
                    Precision in Motion
                  </span>
                </div>

                <h1 className="kml-hero-stagger-2 font-display-hero text-[2.5rem] sm:text-display-hero leading-[1.02] tracking-tighter text-pure-white uppercase">
                  {ODISHA_NETWORK_BRAND.stateLine}
                </h1>

                <p className="kml-hero-stagger-3 font-headline-sm text-headline-sm text-primary">
                  {ODISHA_NETWORK_BRAND.networkLine}
                </p>

                <p className="kml-hero-stagger-3 font-body-lg text-body-lg text-on-surface-variant max-w-2xl leading-relaxed">
                  Explore the HEROINE-EV electric lineup, running-cost tools, and a transparent
                  Odisha charging discovery built across all 30 districts. Every network figure is
                  labelled by its source and verification state.
                </p>

                {/* CTA Cluster */}
                <div className="kml-hero-stagger-4 flex flex-wrap items-center gap-space-md pt-space-xs">
                  <Link
                    href="/test-ride/book"
                    className="kml-cta-torque inline-flex items-center justify-center gap-space-sm px-space-xl py-3.5 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-brand-pink halo-pink-lg"
                  >
                    <Icon name="electric_scooter" className="text-[18px]" />
                    <span>Book Priority Test Ride</span>
                  </Link>
                  <Link
                    href="/charging/locator"
                    className="kml-cta-torque inline-flex items-center justify-center gap-space-sm px-space-lg py-3.5 rounded-full bg-surface-dark/70 backdrop-blur-md text-pure-white border border-surface-border font-badge-pill text-badge-pill uppercase tracking-widest hover:border-primary hover:text-primary"
                  >
                    <Icon name="map" className="text-[18px] text-primary" />
                    <span>Explore Odisha Network</span>
                  </Link>
                </div>

                <p className="text-[11px] font-label-data text-telemetry-muted leading-relaxed max-w-2xl pt-space-xs">
                  {primaryClaim.qualifier}
                </p>
              </div>

              <div className="lg:col-span-6">
                <div className="kml-hero-product-frame relative rounded-3xl bg-gradient-to-b from-[#1A1A1A] via-[#121212] to-[#0B0B0B] p-6 sm:p-8 border border-surface-border shadow-2xl flex flex-col items-center justify-center overflow-hidden">
                  {/* Subtle studio rim light */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(22,166,106,0.16),transparent_62%)]"
                  />
                  {/* Corner precision telemetry reticles */}
                  <span aria-hidden="true" className="absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-primary/70 rounded-tl-sm" />
                  <span aria-hidden="true" className="absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-brand-pink/70 rounded-tr-sm" />
                  <span aria-hidden="true" className="absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-brand-pink/70 rounded-bl-sm" />
                  <span aria-hidden="true" className="absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-primary/70 rounded-br-sm" />
                  <div className="relative z-10 w-full rounded-2xl bg-pure-white/95 p-4 sm:p-6 flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/assets/products/scooter-white-original.png"
                      alt="Original HEROINE-EV Pearl White Electric Scooter"
                      width={818}
                      height={758}
                      loading="eager"
                      decoding="sync"
                      className="w-full max-w-[440px] h-auto object-contain transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                  <div className="relative z-10 w-full mt-4 pt-3 border-t border-surface-border/80 flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-telemetry-muted">
                    <span className="text-pure-white">PULSE S // PEARL WHITE</span>
                    <span className="text-primary">HYPERDRIVE™ · GEN 3</span>
                  </div>
                </div>
              </div>
            </div>
          </Container>
        </div>

        {/* HUD Telemetry Strip — vehicle specifications */}
        <div className="relative z-10 w-full bg-surface-dark/95 backdrop-blur-xl border-t border-surface-border py-space-md">
          <Container>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter">
              {HERO_TELEMETRY_METRICS.map((m) => (
                <TelemetryMetric
                  key={m.label}
                  value={m.value}
                  unit={m.unit}
                  label={m.label}
                  accent={m.accent}
                />
              ))}
            </div>
          </Container>
        </div>
      </section>

      {/* 1B. ODISHA NETWORK PROOF STRIP — 400+ REPORTED, SOURCE-QUALIFIED */}
      <section
        aria-label="Odisha electric mobility network at a glance"
        className="w-full bg-surface border-b border-surface-border"
      >
        <Container>
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-surface-border">
            <div className="py-space-lg md:pr-space-lg">
              <span className="font-label-data text-label-data text-primary uppercase">
                400+ Reported Statewide
              </span>
              <p className="font-headline-lg text-[2rem] leading-tight text-pure-white mt-1 uppercase">
                400+ EV Stations
              </p>
              <p className="font-body-sm text-body-sm text-telemetry-muted mt-2">
                606 installed public charging stations (165 fast, 441 slow) were reported across
                Odisha by PIB PRID=2204635 on 16 Dec 2025. These include independently reported
                stations and are not a HEROINE-EV asset list.
              </p>
            </div>
            <div className="py-space-lg md:px-space-lg">
              <span className="font-label-data text-label-data text-secondary uppercase">
                One Growing Network
              </span>
              <p className="font-headline-lg text-[2rem] leading-tight text-pure-white mt-1 uppercase">
                30 Districts
              </p>
              <p className="font-body-sm text-body-sm text-telemetry-muted mt-2">
                Digital discovery, enquiries, reservations, test-ride requests, service requests,
                and warranty claims are available across all 30 districts of Odisha. Verified
                physical presence is confirmed only with documentary evidence.
              </p>
            </div>
            <div className="py-space-lg md:pl-space-lg">
              <span className="font-label-data text-label-data text-secondary uppercase">
                Transparent Verification
              </span>
              <p className="font-headline-lg text-[2rem] leading-tight text-pure-white mt-1 uppercase">
                0 Verified Owned
              </p>
              <p className="font-body-sm text-body-sm text-telemetry-muted mt-2">
                HEROINE-EV owned, operated, partner, planned, and under-development station counts
                remain 0 verified pending documentary and live OCPP telemetry evidence. No map pins
                are fabricated.
              </p>
            </div>
          </div>
          <div className="pb-space-lg flex flex-wrap gap-space-sm">
            <Link
              href="/charging/locator"
              className="inline-flex items-center gap-space-xs px-space-md py-2 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-primary-fixed transition-colors"
            >
              <span>Explore Odisha Discovery</span>
              <Icon name="arrow_forward" className="text-[16px]" />
            </Link>
            <Link
              href="/charging/coverage"
              className="inline-flex items-center gap-space-xs px-space-md py-2 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:border-primary transition-colors"
            >
              <span>30-District Coverage Matrix</span>
            </Link>
          </div>
        </Container>
      </section>

      {/* 2. FLAGSHIP VEHICLE LINEUP SHOWCASE */}
      <VehicleLineupSection />

      {/* 2B. BRAND LIFESTYLE & ORIGINAL PRODUCT GALLERY */}
      <section className="w-full bg-deep-black py-space-2xl border-b border-surface-border">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-center">
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-pure-white p-4 border border-surface-border overflow-hidden flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/products/scooter-models-original.jpg"
                  alt="HEROINE-EV Electric Scooter Brand Lifestyle"
                  width={765}
                  height={1136}
                  loading="lazy"
                  className="h-[360px] sm:h-[420px] w-auto max-w-full object-contain"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-6">
              <div>
                <span className="font-badge-pill text-badge-pill text-brand-pink uppercase tracking-widest">
                  Authentic Brand Showcase
                </span>
                <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
                  Built for Odisha. Ready for Every Road.
                </h2>
                <p className="font-body-md text-on-surface-variant mt-2">
                  Original HEROINE-EV electric scooter finishes and published specification
                  highlights from the official product portfolio.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { src: '/assets/products/scooter-red-original.png', alt: 'HEROINE-EV Red Electric Scooter', w: 433, h: 506 },
                  { src: '/assets/products/scooter-maroon-original.png', alt: 'HEROINE-EV Maroon Electric Scooter', w: 433, h: 563 },
                  { src: '/assets/products/scooter-black-rapid-original.png', alt: 'HEROINE-EV Matte Black Electric Scooter', w: 408, h: 600 },
                  { src: '/assets/products/scooter-white-front-original.png', alt: 'HEROINE-EV White Front View Scooter', w: 374, h: 548 },
                  { src: '/assets/products/scooter-white-green-original.png', alt: 'HEROINE-EV White and Green Electric Scooter', w: 444, h: 556 },
                  { src: '/assets/products/scooter-white-original.png', alt: 'HEROINE-EV Pearl White Scooter', w: 818, h: 758 },
                ].map((item) => (
                  <div
                    key={item.src}
                    className="rounded-2xl bg-pure-white p-3 border border-surface-border flex items-center justify-center h-36"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.src}
                      alt={item.alt}
                      width={item.w}
                      height={item.h}
                      loading="lazy"
                      className="max-h-28 w-auto object-contain"
                    />
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-pure-white p-4 border border-surface-border flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/specifications/scooter-specifications-strip.png"
                  alt="HEROINE-EV Specifications: Hydraulic Suspension, USB Charging, 5-6 HRS Charging Time, 100-150 KG Load Capacity, Available Colors"
                  width={875}
                  height={285}
                  loading="lazy"
                  className="w-full max-w-[620px] h-auto object-contain"
                />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 3. PROPRIETARY BATTERY & POWERTRAIN DEEP-DIVE */}
      <section className="w-full bg-surface py-space-2xl border-b border-surface-border overflow-hidden">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-2xl items-center">
            <div className="lg:col-span-6 relative">
              <div className="relative rounded-lg overflow-hidden border border-surface-border bg-surface-dark shadow-[0_0_40px_rgba(0,0,0,0.8)]">
                <StitchImage
                  src="/images/stitch/05-heroine-hyperdrive-swappable-battery-aa64c269.jpg"
                  alt="HEROINE HyperDrive Swappable Battery Pack Cutaway in Smart Dock"
                  className="w-full h-auto object-cover"
                />
                <div className="absolute bottom-space-md left-space-md right-space-md p-space-sm bg-surface-dark/90 backdrop-blur-md rounded-md border border-surface-border flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-space-sm">
                    <MotionSignal accent="primary" size="sm" />
                    <span className="font-label-data text-label-data text-pure-white uppercase">
                      HYPERDRIVE™ CELL MATRIX
                    </span>
                  </div>
                  <span className="font-label-data text-label-data text-primary">
                    PUBLISHED SPEC: 3.94 kWh DUAL PACK
                  </span>
                </div>
              </div>

              <div className="hidden sm:flex absolute -top-4 -right-4 bg-deep-black border border-primary/40 px-space-md py-2 rounded-full shadow-xl items-center gap-space-xs">
                <Icon name="battery_charging_full" className="text-primary text-[18px]" />
                <span className="font-badge-pill text-badge-pill text-pure-white uppercase">
                  65 MIN FAST DOCK
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-space-lg">
              <div className="flex flex-col gap-space-xs">
                <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                  Powertrain Architecture
                </span>
                <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase leading-tight">
                  HyperDrive™ Dual-Core Architecture.
                  <br />
                  <span className="text-primary">Unplug. Charge. Ride.</span>
                </h2>
                <p className="font-body-md text-body-md text-telemetry-muted">
                  Designed around removable battery packs and home docking, so charging does not
                  depend on a fixed parking cable. Published Pulse S figures are shown in the
                  specifications below; final delivered specifications are subject to confirmation.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
                {[
                  {
                    icon: 'water_drop',
                    title: 'IP67 Shield',
                    desc: 'Pack enclosure designed for dust and water resistance in monsoon conditions.',
                  },
                  {
                    icon: 'sync',
                    title: 'Removable Packs',
                    desc: 'Packs can be charged inside the vehicle or removed for indoor charging.',
                  },
                  {
                    icon: 'memory',
                    title: 'Battery Management',
                    desc: 'Pack electronics monitor voltage and temperature and help isolate faults.',
                  },
                  {
                    icon: 'bolt',
                    title: 'Rapid Home Dock',
                    desc: 'Published charging guidance targets 0–80% in about 65 minutes with the fast dock.',
                  },
                ].map((pillar) => (
                  <div
                    key={pillar.title}
                    className="p-space-md bg-surface-dark rounded-md border border-surface-border"
                  >
                    <div className="flex items-center gap-space-xs mb-1 text-primary">
                      <Icon name={pillar.icon} className="text-[20px]" />
                      <span className="font-headline-sm text-headline-sm text-pure-white">
                        {pillar.title}
                      </span>
                    </div>
                    <p className="font-body-sm text-body-sm text-telemetry-muted">{pillar.desc}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-space-md pt-space-xs">
                <Link
                  href="/academy"
                  className="kml-cta-torque inline-flex items-center gap-space-xs font-badge-pill text-badge-pill uppercase text-primary hover:text-primary-fixed"
                >
                  <span>Explore EV Care Guides</span>
                  <Icon name="arrow_forward" className="text-[16px]" />
                </Link>
              </div>
            </div>
          </div>

          {/* KML Energy Conduction Interactive Schematic */}
          <KineticReveal family="precision" className="mt-space-xl">
            <EnergyPath mode="discharge" />
          </KineticReveal>
        </Container>
      </section>

      {/* 4. LIVE INTERACTIVE SAVINGS TEASER WIDGET */}
      <SavingsTeaserSection />

      {/* 5. ODISHA CHARGING NETWORK DISCOVERY TEASER — HONEST, SOURCE-QUALIFIED */}
      <section id="charging" className="w-full bg-surface py-space-2xl border-b border-surface-border">
        <Container>
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-space-md mb-space-xl">
            <div>
              <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                Odisha Electric Mobility Network
              </span>
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
                {ODISHA_NETWORK_BRAND.networkLine}
              </h2>
              <p className="font-body-md text-body-md text-telemetry-muted max-w-3xl">
                606 installed public EV charging stations (165 fast, 441 slow) were reported
                statewide across Odisha by PIB PRID=2204635 on 16 Dec 2025. Live status,
                per-district counts, coordinates, and HEROINE-EV ownership are pending
                verification — so no station pins are shown.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-space-sm">
              <Link
                href="/charging/coverage"
                className="px-space-sm py-1 bg-surface-dark rounded-full border border-surface-border text-telemetry-muted hover:text-pure-white font-label-data text-label-data"
              >
                <span className="text-primary font-bold">30 DISTRICTS</span> DIGITAL COVERAGE
              </Link>
              <Link
                href="/charging/locator"
                className="inline-flex items-center gap-space-xs px-space-md py-2 bg-primary text-deep-black font-badge-pill text-badge-pill uppercase rounded-full hover:bg-primary-fixed transition-colors"
              >
                <span>Odisha Discovery</span>
                <Icon name="map" className="text-[16px]" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-stretch">
            <div className="lg:col-span-8 relative min-h-[380px] rounded-lg overflow-hidden border border-surface-border">
              <StitchImage
                src="/images/stitch/06-background-image-fbb766cd.png"
                alt="Illustrative Odisha electric mobility map background without station pins"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-deep-black/45 backdrop-blur-[1px]" />

              <div className="absolute top-4 left-4 right-4 p-3 rounded-xl bg-surface-dark/95 border border-surface-border max-w-md">
                <span className="font-badge-pill text-[10px] text-secondary uppercase block">
                  Map illustration only — no station pins displayed
                </span>
                <p className="font-body-sm text-body-sm text-telemetry-muted mt-1">
                  Station coordinates are not shown because no individual Odisha station location
                  has been verified in this platform. Discover districts and source-qualified
                  statewide reporting instead.
                </p>
              </div>

              <div className="absolute bottom-space-md left-space-md right-space-md bg-surface-dark/95 backdrop-blur-md p-space-sm rounded-md border border-surface-border">
                <div className="font-label-data text-[11px] text-telemetry-muted uppercase">
                  Source: {ODISHA_VERIFIED_NETWORK.reportedSourceTitle}
                </div>
                <div className="font-headline-sm text-headline-sm text-pure-white mt-0.5">
                  {ODISHA_VERIFIED_NETWORK.reportedStatewideInstalledStations} Installed Stations
                  Reported Statewide
                </div>
                <div className="text-primary font-label-data text-[11px] mt-0.5">
                  ● {ODISHA_VERIFIED_NETWORK.reportedFastChargers} Fast /{' '}
                  {ODISHA_VERIFIED_NETWORK.reportedSlowChargers} Slow · Independent reported
                  stations · Not a HEROINE-EV asset list
                </div>
                <div className="text-telemetry-muted font-label-data text-[10px] mt-1">
                  HEROINE-EV verified owned/operated/partner/planned stations:{' '}
                  {ODISHA_VERIFIED_NETWORK.heroineEvOwnedVerified} · Live OCPP telemetry: pending
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col justify-between gap-space-sm">
              <div className="p-space-md bg-surface-dark rounded-md border border-surface-border">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-headline-sm text-headline-sm text-pure-white">
                    Reported Statewide Presence
                  </span>
                  <span className="font-label-data text-label-data text-primary">
                    PIB 16 DEC 2025
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-telemetry-muted mb-space-sm">
                  606 installed public stations reported across Odisha in the cited PIB release.
                  Installation count does not guarantee live uptime.
                </p>
                <div className="flex items-center gap-space-xs text-primary font-label-data text-[11px]">
                  <Icon name="check_circle" className="text-[14px]" />
                  <span>Source-cited · Live verification pending</span>
                </div>
              </div>

              <div className="p-space-md bg-surface-dark rounded-md border border-surface-border">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-headline-sm text-headline-sm text-pure-white">
                    HEROINE-EV Verified Network
                  </span>
                  <span className="font-label-data text-label-data text-secondary">
                    0 VERIFIED
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-telemetry-muted mb-space-sm">
                  Owned, operated, partner, planned, and under-development station categories are
                  tracked transparently and remain unverified until documentary and telemetry
                  evidence exists.
                </p>
                <div className="flex items-center gap-space-xs text-secondary font-label-data text-[11px]">
                  <Icon name="verified_user" className="text-[14px]" />
                  <span>No fabricated pins or bay counts</span>
                </div>
              </div>

              <Link
                href="/ownership/roadside"
                className="p-space-md bg-surface-dark rounded-md border border-surface-border hover:border-primary transition-colors block"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-headline-sm text-headline-sm text-pure-white">
                    Roadside Assistance Request
                  </span>
                  <span className="font-label-data text-label-data text-pure-white">
                    ODISHA DESK
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-telemetry-muted">
                  Submit a breakdown request with location and safety status. Dispatch coverage is
                  confirmed after triage.
                </p>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* 5B. PARTNERSHIP, SERVICE & ODISHA ACCESS */}
      <section className="w-full bg-deep-black py-space-2xl border-b border-surface-border">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-start">
            <div className="lg:col-span-5 flex flex-col gap-space-md">
              <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
                Partnership &amp; Owner Care
              </span>
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
                Built With Odisha. For Odisha.
              </h2>
              <p className="font-body-md text-body-md text-telemetry-muted">
                Whether you are exploring a dealership or fleet partnership, want to host a charging
                site, or need support as an owner, every request routes through one transparent
                Odisha desk. Partnership and physical-network announcements are published only after
                agreements are verified.
              </p>
              <div className="flex flex-wrap gap-space-sm pt-space-xs">
                <Link
                  href="/contact/inquiry?topic=Dealership%20%26%20Studio%20Info"
                  className="inline-flex items-center gap-space-xs px-space-lg py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-primary-fixed transition-colors"
                >
                  <span>Partnership Enquiry</span>
                  <Icon name="handshake" className="text-[18px]" />
                </Link>
                <Link
                  href="/ownership"
                  className="inline-flex items-center gap-space-xs px-space-lg py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:border-primary transition-colors"
                >
                  <span>Owner Support Hub</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  icon: 'build',
                  title: 'Service & Warranty',
                  desc: 'Submit service requests, review warranty claim guidance, and raise roadside assistance requests. Physical centres appear only after verification.',
                  href: '/ownership',
                  cta: 'Ownership Hub',
                },
                {
                  icon: 'storefront',
                  title: 'Odisha Network Registry',
                  desc: 'Search registry entries by Odisha city or PIN code. Physical locations and partner details are confirmed before publication.',
                  href: '/dealers',
                  cta: 'Open Registry',
                },
                {
                  icon: 'electric_scooter',
                  title: 'Test Ride Requests',
                  desc: 'Share your preferred model, district, location mode, and time window. The Odisha team confirms availability after review.',
                  href: '/test-ride/book',
                  cta: 'Book a Test Ride',
                },
                {
                  icon: 'groups',
                  title: 'Careers in Odisha',
                  desc: 'Explore open roles across engineering, industrial design, and charging network operations.',
                  href: '/careers',
                  cta: 'View Open Roles',
                },
              ].map((card) => (
                <Link
                  key={card.title}
                  href={card.href}
                  className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border hover:border-primary transition-colors flex flex-col justify-between gap-space-md"
                >
                  <div>
                    <Icon name={card.icon} className="text-primary text-[26px] mb-2" />
                    <h3 className="font-headline-sm text-pure-white uppercase">{card.title}</h3>
                    <p className="font-body-sm text-body-sm text-telemetry-muted mt-1.5">
                      {card.desc}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-label-data text-label-data uppercase text-primary">
                    {card.cta}
                    <Icon name="arrow_forward" className="text-[15px]" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* 6. HEROINE CONNECTED OS TELEMETRY PREVIEW */}
      <section
        id="telemetry-cockpit"
        className="w-full bg-deep-black py-space-2xl border-b border-surface-border"
      >
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-2xl items-center">
            <div className="lg:col-span-6 flex flex-col gap-space-md">
              <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
                Connected Interface Preview
              </span>
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
                HEROINE OS.
                <br />
                The Intelligence Between Rider &amp; Machine.
              </h2>
              <p className="font-body-md text-body-md text-telemetry-muted">
                A connected cockpit roadmap designed around telemetry visibility, phone-as-key
                convenience, proximity alerts, and over-the-air updates. The dashboard graphic
                below is an illustrative preview, not live vehicle data.
              </p>

              <div className="flex flex-col gap-space-xs mt-space-sm">
                <div className="p-space-md bg-surface-dark rounded-md border border-surface-border flex items-start gap-space-md">
                  <Icon name="key_vertical" className="text-primary text-[24px]" />
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-pure-white">
                      Phone-as-Key &amp; Smart NFC
                    </h3>
                    <p className="font-body-sm text-body-sm text-telemetry-muted">
                      Proximity-based unlock convenience with NFC key support. Feature
                      availability varies by delivered vehicle.
                    </p>
                  </div>
                </div>

                <div className="p-space-md bg-surface-dark rounded-md border border-surface-border flex items-start gap-space-md">
                  <Icon name="crisis_alert" className="text-secondary text-[24px]" />
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-pure-white">
                      Guardian Fencing Alerts
                    </h3>
                    <p className="font-body-sm text-body-sm text-telemetry-muted">
                      Movement and tilt alerts with remote wheel-lock support where enabled.
                    </p>
                  </div>
                </div>

                <div className="p-space-md bg-surface-dark rounded-md border border-surface-border flex items-start gap-space-md">
                  <Icon name="system_update_alt" className="text-pure-white text-[24px]" />
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-pure-white">
                      Over-the-Air Updates
                    </h3>
                    <p className="font-body-sm text-body-sm text-telemetry-muted">
                      Planned cabin and riding refinements delivered remotely when compatible.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex justify-center">
              <CockpitMockupCard />
            </div>
          </div>
        </Container>
      </section>

      {/* 7. TEST RIDE & ODISHA NETWORK DISCOVERY BANNER */}
      <section
        id="dealer-locator"
        className="w-full bg-surface-dark py-space-2xl border-b border-surface-border"
      >
        <Container>
          <div className="relative rounded-2xl bg-gradient-to-r from-surface-container-lowest via-surface-dark to-surface-container-lowest p-space-lg lg:p-space-2xl border border-surface-border overflow-hidden">
            <div className="relative z-10 max-w-3xl flex flex-col gap-space-md">
              <div className="inline-flex items-center gap-space-xs px-space-sm py-1 bg-primary/20 text-primary font-badge-pill text-badge-pill uppercase rounded-full w-max border border-primary/40">
                <span>Odisha-Wide Access</span>
              </div>
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
                Test The Surge. Experience HEROINE-EV.
              </h2>
              <p className="font-body-md text-body-md text-telemetry-muted">
                Search the Odisha network registry by city or PIN code, or book a priority test-ride
                request. Verified physical locations appear only once documentary confirmation is
                attached.
              </p>

              <DealerBannerSearch />

              <div className="flex flex-wrap items-center gap-space-lg pt-space-xs text-telemetry-muted font-label-data text-label-data uppercase">
                <span className="flex items-center gap-1">
                  <Icon name="verified" className="text-primary text-[16px]" /> 30 Districts Digital
                  Coverage
                </span>
                <span className="flex items-center gap-1">
                  <Icon name="home_repair_service" className="text-primary text-[16px]" /> Test-Ride
                  Requests Accepted Online
                </span>
              </div>
            </div>

            <div className="absolute -right-20 -bottom-20 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
          </div>
        </Container>
      </section>

      {/* 8. NETWORK TRANSPARENCY & FAQ ACCORDION */}
      <section className="w-full bg-deep-black py-space-2xl">
        <Container>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter pb-space-2xl border-b border-surface-border mb-space-2xl">
            <div className="p-space-lg bg-surface rounded-md border border-surface-border flex flex-col justify-between">
              <div>
                <span className="font-label-data text-label-data text-primary uppercase">
                  Reported Statewide
                </span>
                <p className="font-headline-sm text-headline-sm text-pure-white mt-2">
                  400+ EV stations reported across Odisha.
                </p>
                <p className="font-body-sm text-body-sm text-telemetry-muted mt-2">
                  606 installed stations (165 fast, 441 slow) reported statewide per PIB
                  PRID=2204635, 16 Dec 2025. Includes independently reported stations; not a
                  HEROINE-EV asset list.
                </p>
              </div>
              <span className="font-label-data text-label-data text-telemetry-muted mt-space-md block">
                SOURCE: PIB PRID=2204635 · 16 DEC 2025
              </span>
            </div>

            <div className="p-space-lg bg-surface rounded-md border border-surface-border flex flex-col justify-between">
              <div>
                <span className="font-label-data text-label-data text-secondary uppercase">
                  HEROINE-EV Verified Network
                </span>
                <p className="font-display-hero text-[2.25rem] text-pure-white leading-none mt-2">
                  {ODISHA_VERIFIED_NETWORK.heroineEvOwnedVerified}
                </p>
                <p className="font-body-md text-body-md text-pure-white mt-2">
                  owned / operated stations verified today.
                </p>
                <p className="font-body-sm text-body-sm text-telemetry-muted mt-2">
                  Partner, planned, and under-development counts remain 0 verified pending
                  documentary proof and live OCPP telemetry.
                </p>
              </div>
              <span className="font-label-data text-label-data text-telemetry-muted mt-space-md block">
                VERIFICATION STATUS: PENDING EVIDENCE
              </span>
            </div>

            <div className="p-space-lg bg-surface rounded-md border border-surface-border flex flex-col justify-between">
              <div>
                <span className="font-label-data text-label-data text-secondary uppercase">
                  Digital Coverage
                </span>
                <p className="font-display-hero text-[2.25rem] text-pure-white leading-none mt-2">
                  {ODISHA_VERIFIED_NETWORK.districtsWithDigitalServiceCoverage}
                </p>
                <p className="font-body-md text-body-md text-pure-white mt-2">
                  Odisha districts with digital service access.
                </p>
                <p className="font-body-sm text-body-sm text-telemetry-muted mt-2">
                  Enquiries, reservations, test-ride requests, service requests, and warranty claims
                  are available online statewide.
                </p>
              </div>
              <span className="font-label-data text-label-data text-telemetry-muted mt-space-md block">
                PHYSICAL PRESENCE: VERIFICATION PENDING
              </span>
            </div>
          </div>

          <div className="max-w-4xl mx-auto flex flex-col gap-space-lg">
            <div className="text-center flex flex-col gap-space-xs">
              <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                Inquiries &amp; Clarifications
              </span>
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
                Frequently Asked Questions
              </h2>
            </div>

            <HomeFaqAccordion />
          </div>
        </Container>
      </section>
    </div>
  );
}
