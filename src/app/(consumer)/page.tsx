import React from 'react';
import Link from 'next/link';
import { HERO_TELEMETRY_METRICS } from '@/data/vehicles';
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

export default function HomePage() {
  return (
    <div className="flex flex-col w-full">
      {/* 1. CINEMATIC HERO SECTION — KML IGNITION SIGNATURE */}
      <section className="relative w-full min-h-[88vh] flex flex-col justify-between overflow-hidden bg-deep-black">
        {/* KML Ignition Hairline Trace & Controlled Light Sweep */}
        <div aria-hidden="true" className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] z-20 overflow-hidden">
          <div className="kml-hero-trace h-full w-full bg-gradient-to-r from-primary via-brand-pink to-transparent" />
          <div className="kml-hero-beam absolute top-0 left-0 h-full w-1/3 bg-gradient-to-r from-transparent via-pure-white to-transparent" />
        </div>

        {/* Live Telemetry Status Beacon */}
        <div className="relative z-10 w-full pt-space-lg">
          <Container className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-space-sm bg-surface-dark/80 backdrop-blur-md px-space-md py-1.5 rounded-full border border-surface-border">
              <MotionSignal accent="primary" size="sm" />
              <span className="font-badge-pill text-badge-pill uppercase text-pure-white tracking-widest">
                GEN 3 TELEMETRY CORE ONLINE
              </span>
              <span className="text-surface-border hidden sm:inline">|</span>
              <span className="font-label-data text-label-data text-primary hidden sm:inline">
                OTA 4.2 LIVE
              </span>
            </div>

            <div className="hidden md:flex items-center gap-space-xs text-telemetry-muted font-label-data text-label-data">
              <span>GRID FREQUENCY: 50.1 Hz</span>
              <span className="text-surface-border">·</span>
              <span>SUPERGRID STATIONS ACTIVE: 2,412</span>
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
                    Hyper-Performance Flagship
                  </span>
                  <span className="text-telemetry-muted font-label-data text-label-data uppercase tracking-widest">
                    Elegance in Motion
                  </span>
                </div>

                <h1 className="kml-hero-stagger-2 font-display-hero text-[2.5rem] sm:text-display-hero leading-[1.05] tracking-tighter text-pure-white uppercase">
                  Precision in Motion.
                  <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-pure-white via-primary to-primary-fixed">
                    The All-Electric Pulse S.
                  </span>
                </h1>

                <p className="kml-hero-stagger-3 font-body-lg text-body-lg text-on-surface-variant max-w-2xl leading-relaxed">
                  Aerodynamic carbon monocoque, dual swappable HyperDrive™ cells, and 165 km
                  real-world range. Engineered without compromise for sensory hyperspeed.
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
                  <a
                    href="#telemetry-cockpit"
                    className="kml-cta-torque inline-flex items-center justify-center gap-space-sm px-space-lg py-3.5 rounded-full bg-surface-dark/70 backdrop-blur-md text-pure-white border border-surface-border font-badge-pill text-badge-pill uppercase tracking-widest hover:border-primary hover:text-primary"
                  >
                    <Icon name="analytics" className="text-[18px] text-primary" />
                    <span>Explore Vehicle Telemetry</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="kml-hero-product-frame relative rounded-3xl bg-pure-white p-6 sm:p-8 border border-surface-border shadow-2xl flex items-center justify-center">
                  {/* Corner precision telemetry reticles */}
                  <span aria-hidden="true" className="absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-primary/70 rounded-tl-sm" />
                  <span aria-hidden="true" className="absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-brand-pink/70 rounded-tr-sm" />
                  <span aria-hidden="true" className="absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-brand-pink/70 rounded-bl-sm" />
                  <span aria-hidden="true" className="absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-primary/70 rounded-br-sm" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/assets/products/scooter-white-original.png"
                    alt="Original HEROINE-EV Pearl White Electric Scooter"
                    width={818}
                    height={758}
                    loading="eager"
                    decoding="sync"
                    className="w-full max-w-[460px] h-auto object-contain"
                  />
                </div>
              </div>
            </div>
          </Container>
        </div>

        {/* HUD Telemetry Strip */}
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
                  Elegance in Motion
                </h2>
                <p className="font-body-md text-on-surface-variant mt-2">
                  Original HEROINE-EV electric scooter finishes and verified specification highlights from the official product portfolio.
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
                      HYPERDRIVE™ CELL MATRIX V3.2
                    </span>
                  </div>
                  <span className="font-label-data text-label-data text-primary">
                    60V · 30Ah · 1.97 kWh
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
                  Powertrain Supremacy
                </span>
                <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase leading-tight">
                  HyperDrive™ Dual-Core Architecture.
                  <br />
                  <span className="text-primary">Unplug. Swap. Elevate.</span>
                </h2>
                <p className="font-body-md text-body-md text-telemetry-muted">
                  Ditch the extension cable forever. Designed from aircraft-grade cast aluminum with
                  aerospace cell encapsulation, each 8.2 kg pack slides effortlessly from scooter to
                  living room smart dock.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
                {[
                  {
                    icon: 'water_drop',
                    title: 'IP67 Shield',
                    desc: 'Fully submerged dust & water resistant. Monsoons conquered without power degradation.',
                  },
                  {
                    icon: 'sync',
                    title: '1,500 Cycles',
                    desc: 'Over 240,000 km lifespan with under 15% cell degradation via smart cathode chemistry.',
                  },
                  {
                    icon: 'memory',
                    title: 'Neural BMS',
                    desc: 'Continuous millivolt micro-balancing, dynamic thermal regulation, and fault isolation.',
                  },
                  {
                    icon: 'bolt',
                    title: '65 Min 0-80%',
                    desc: 'Rapid dock recharge compatible with 15A domestic wall outlets with zero home rewiring.',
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
                  <span>Read Battery Safety Whitepaper</span>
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

      {/* 5. CHARGING SUPERGRID ECOSYSTEM & MAP TEASER */}
      <section id="charging" className="w-full bg-surface py-space-2xl border-b border-surface-border">
        <Container>
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-space-md mb-space-xl">
              <div>
                <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                  Odisha Electric Mobility
                </span>
                <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
                  Discover EV Charging Across Odisha
                </h2>
                <p className="font-body-md text-body-md text-telemetry-muted">
                  Explore EV charging discovery across all 30 districts of Odisha (PIB 16 Dec 2025: 606 installed stations reported; live status subject to verification).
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
                  <span>Odisha Locator</span>
                  <Icon name="map" className="text-[16px]" />
                </Link>
              </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-stretch">
            <div className="lg:col-span-8 relative min-h-[380px] rounded-lg overflow-hidden border border-surface-border">
              <StitchImage
                src="/images/stitch/06-background-image-fbb766cd.png"
                alt="Odisha EV Charging Discovery Map"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-deep-black/30 backdrop-blur-[1px]" />

              <Link
                href="/charging/locator"
                className="kml-card-precision absolute top-1/4 left-4 sm:left-1/3 p-2 bg-surface-dark/95 border border-primary rounded-full shadow-lg flex items-center gap-1.5"
              >
                <MotionSignal accent="primary" size="sm" />
                <span className="font-badge-pill text-[10px] text-pure-white uppercase pr-1">
                  Bhubaneswar Corridor (Khordha)
                </span>
              </Link>

              <Link
                href="/charging/locator"
                className="kml-card-precision absolute bottom-1/3 right-4 sm:right-1/4 p-2 bg-surface-dark/95 border border-secondary rounded-full shadow-lg flex items-center gap-1.5"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                <span className="font-badge-pill text-[10px] text-pure-white uppercase pr-1">
                  Cuttack · Puri · Rourkela Grid
                </span>
              </Link>

              <div className="absolute bottom-space-md left-space-md bg-surface-dark/90 backdrop-blur-md p-space-sm rounded-md border border-surface-border">
                <div className="font-label-data text-[11px] text-telemetry-muted uppercase">
                  Primary Region: Odisha (30 Districts) · PIB Dec 2025 Source
                </div>
                <div className="font-headline-sm text-headline-sm text-pure-white">
                  Odisha EV Mobility Network
                </div>
                <div className="text-primary font-label-data text-[11px] mt-0.5">
                  ● 606 Installed Stations Reported (165 Fast / 441 Slow)
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col justify-between gap-space-sm">
              <div className="p-space-md bg-surface-dark rounded-md border border-surface-border">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-headline-sm text-headline-sm text-pure-white">
                    Automated Swap Hubs
                  </span>
                  <span className="font-label-data text-label-data text-primary">90 SECONDS</span>
                </div>
                <p className="font-body-sm text-body-sm text-telemetry-muted mb-space-sm">
                  Drive in, authenticate via NFC helmet or app, robot ejects fresh cell, drive away.
                </p>
                <div className="flex items-center gap-space-xs text-primary font-label-data text-[11px]">
                  <Icon name="check_circle" className="text-[14px]" />
                  <span>1,240 Swaps Completed Today</span>
                </div>
              </div>

              <div className="p-space-md bg-surface-dark rounded-md border border-surface-border">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-headline-sm text-headline-sm text-pure-white">
                    Home Dock Pro
                  </span>
                  <span className="font-label-data text-label-data text-secondary">
                    3.3 kW DUAL
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-telemetry-muted mb-space-sm">
                  Intelligent dual-pack docking station mounts on any wall. Solar-feed inverter
                  ready.
                </p>
                <div className="flex items-center gap-space-xs text-secondary font-label-data text-[11px]">
                  <Icon name="solar_power" className="text-[14px]" />
                  <span>Clean Energy Grid Compatible</span>
                </div>
              </div>

              <Link
                href="/ownership/roadside"
                className="p-space-md bg-surface-dark rounded-md border border-surface-border hover:border-primary transition-colors block"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-headline-sm text-headline-sm text-pure-white">
                    Emergency SOS Grid
                  </span>
                  <span className="font-label-data text-label-data text-pure-white">
                    24/7 ROADSIDE
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-telemetry-muted">
                  Mobile battery dispatch van support across supported tier-1 corridors.
                </p>
              </Link>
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
                Next-Gen Interface
              </span>
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
                HEROINE OS 4.0.
                <br />
                The Synapse Between Human &amp; Machine.
              </h2>
              <p className="font-body-md text-body-md text-telemetry-muted">
                Continuous cloud link with 5G embedded eSIM. Real-time predictive telemetry,
                auto-lock proximity fencing, riding dynamics scoring, and crash-sensing blackbox
                algorithms.
              </p>

              <div className="flex flex-col gap-space-xs mt-space-sm">
                <div className="p-space-md bg-surface-dark rounded-md border border-surface-border flex items-start gap-space-md">
                  <Icon name="key_vertical" className="text-primary text-[24px]" />
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-pure-white">
                      Phone-as-Key &amp; Smart NFC
                    </h3>
                    <p className="font-body-sm text-body-sm text-telemetry-muted">
                      Approaching within 1.5 meters unlocks handle locks and boots digital cockpit
                      automatically.
                    </p>
                  </div>
                </div>

                <div className="p-space-md bg-surface-dark rounded-md border border-surface-border flex items-start gap-space-md">
                  <Icon name="crisis_alert" className="text-secondary text-[24px]" />
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-pure-white">
                      Autonomous Guardian Fencing
                    </h3>
                    <p className="font-body-sm text-body-sm text-telemetry-muted">
                      Live perimeter tracking, anti-tamper gyroscope tilt alerts, and remote
                      wheel-lock immobilizer.
                    </p>
                  </div>
                </div>

                <div className="p-space-md bg-surface-dark rounded-md border border-surface-border flex items-start gap-space-md">
                  <Icon name="system_update_alt" className="text-pure-white text-[24px]" />
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-pure-white">
                      Continuous OTA Performance Tuning
                    </h3>
                    <p className="font-body-sm text-body-sm text-telemetry-muted">
                      New motor algorithms, throttle curves, and user interface themes delivered over
                      the air.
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

      {/* 7. TEST RIDE & DEALERSHIP DISCOVERY BANNER */}
      <section
        id="dealer-locator"
        className="w-full bg-surface-dark py-space-2xl border-b border-surface-border"
      >
        <Container>
          <div className="relative rounded-2xl bg-gradient-to-r from-surface-container-lowest via-surface-dark to-surface-container-lowest p-space-lg lg:p-space-2xl border border-surface-border overflow-hidden">
            <div className="relative z-10 max-w-3xl flex flex-col gap-space-md">
              <div className="inline-flex items-center gap-space-xs px-space-sm py-1 bg-primary/20 text-primary font-badge-pill text-badge-pill uppercase rounded-full w-max border border-primary/40">
                <span>Instant Dispatch</span>
              </div>
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
                Test The Surge. Experience HEROINE in Person.
              </h2>
              <p className="font-body-md text-body-md text-telemetry-muted">
                Locate your nearest flagship studio or schedule a doorstep test ride delivered by an
                official engineering concierge.
              </p>

              <DealerBannerSearch />

              <div className="flex flex-wrap items-center gap-space-lg pt-space-xs text-telemetry-muted font-label-data text-label-data uppercase">
                <span className="flex items-center gap-1">
                  <Icon name="verified" className="text-primary text-[16px]" /> 68 Studios
                  Nationwide
                </span>
                <span className="flex items-center gap-1">
                  <Icon name="home_repair_service" className="text-primary text-[16px]" /> Doorstep
                  Drop-Off Available
                </span>
              </div>
            </div>

            <div className="absolute -right-20 -bottom-20 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
          </div>
        </Container>
      </section>

      {/* 8. PRESS ENDORSEMENTS & FAQ ACCORDION */}
      <section className="w-full bg-deep-black py-space-2xl">
        <Container>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter pb-space-2xl border-b border-surface-border mb-space-2xl">
            <div className="p-space-lg bg-surface rounded-md border border-surface-border flex flex-col justify-between">
              <p className="font-body-md text-body-md text-pure-white italic mb-space-md">
                &ldquo;HEROINE Pulse S makes conventional ICE two-wheelers feel like relics of the
                steam era. Pure sensory acceleration.&rdquo;
              </p>
              <div className="flex items-center justify-between">
                <span className="font-headline-sm text-headline-sm text-primary uppercase">
                  AUTOCAR
                </span>
                <span className="font-label-data text-label-data text-telemetry-muted">
                  ★★★★★ 9.4/10
                </span>
              </div>
            </div>

            <div className="p-space-lg bg-surface rounded-md border border-surface-border flex flex-col justify-between">
              <p className="font-body-md text-body-md text-pure-white italic mb-space-md">
                &ldquo;The swappable dual-pack battery dock is an industrial triumph. Solving
                charging anxiety for high-density apartments.&rdquo;
              </p>
              <div className="flex items-center justify-between">
                <span className="font-headline-sm text-headline-sm text-secondary uppercase">
                  TOPGEAR
                </span>
                <span className="font-label-data text-label-data text-telemetry-muted">
                  EV OF THE YEAR
                </span>
              </div>
            </div>

            <div className="p-space-lg bg-surface rounded-md border border-surface-border flex flex-col justify-between">
              <p className="font-body-md text-body-md text-pure-white italic mb-space-md">
                &ldquo;Brutal precision handling, razor-sharp telemetry, and sub-3-second
                acceleration. The benchmark for next-gen mobility.&rdquo;
              </p>
              <div className="flex items-center justify-between">
                <span className="font-headline-sm text-headline-sm text-pure-white uppercase">
                  EV TIMES
                </span>
                <span className="font-label-data text-label-data text-telemetry-muted">
                  EDITOR&apos;S CHOICE
                </span>
              </div>
            </div>
          </div>

          <div className="max-w-4xl mx-auto flex flex-col gap-space-lg">
            <div className="text-center flex flex-col gap-space-xs">
              <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                Inquiries &amp; Clarifications
              </span>
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
                Frequently Questioned
              </h2>
            </div>

            <HomeFaqAccordion />
          </div>
        </Container>
      </section>
    </div>
  );
}
