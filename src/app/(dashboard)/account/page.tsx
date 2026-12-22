'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { MotionSignal } from '@/components/motion/MotionSignal';
import { StitchImage } from '@/components/ui/StitchImage';

type LifecycleState = 'D' | 'B' | 'C' | 'E';

export default function AccountOverviewPage() {
  const [simState, setSimState] = useState<LifecycleState>('D');
  const [locked, setLocked] = useState(false);
  const [trunkOpen, setTrunkOpen] = useState(false);
  const [sentryActive, setSentryActive] = useState(false);
  const [preConditioning, setPreConditioning] = useState(false);

  return (
    <div className="flex flex-col w-full px-margin-mobile md:px-margin py-space-xl gap-space-2xl">
      {/* Top Context HUD & Owner Greeting */}
      <section className="flex flex-col gap-space-lg">
        <div className="flex flex-wrap items-center justify-between gap-space-md">
          <div className="flex flex-wrap items-center gap-space-sm">
            <span className="px-space-sm py-1 rounded-full bg-surface-container-high text-primary font-badge-pill text-badge-pill uppercase tracking-widest flex items-center gap-1.5">
              <MotionSignal accent="primary" size="xs" />
              SYNAPSE CLOUD SYNCED (3s AGO)
            </span>
            <span className="text-surface-border text-label-data">/</span>
            <span className="font-label-data text-label-data text-telemetry-muted">
              ILLUSTRATIVE PREVIEW // NOT LIVE VEHICLE DATA
            </span>
          </div>
          <div className="flex items-center gap-space-sm">
            <span className="font-label-data text-label-data text-telemetry-muted">
              SECURITY HASH:
            </span>
            <span className="font-label-data text-label-data text-pure-white bg-surface-container-lowest px-2 py-0.5 rounded font-mono">
              0x8841-A9F-PULSE
            </span>
          </div>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-space-lg">
          <div className="flex flex-col gap-space-xs">
            <div className="flex flex-wrap items-center gap-space-sm">
              <span className="font-badge-pill text-badge-pill px-space-sm py-0.5 rounded-full bg-secondary-container/30 text-secondary">
                FOUNDING FLEET RIDER // TIER 1
              </span>
              <span className="font-label-data text-label-data text-telemetry-muted">
                DRIVER ID: <span className="text-pure-white font-mono">HRN-DRV-88419</span>
              </span>
            </div>
            <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white tracking-tight uppercase">
              WELCOME BACK, AARAV MEHTA
            </h1>
          </div>

          {/* Lifecycle State Simulator Switcher */}
          <div className="flex flex-col gap-space-xs bg-surface-container-lowest p-2 rounded-2xl border border-surface-border">
            <span className="font-badge-pill text-badge-pill text-telemetry-muted uppercase px-2">
              Adaptive Cockpit Simulation
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {[
                { id: 'D', label: 'State D: Active Owner' },
                { id: 'B', label: 'State B: Shortlist' },
                { id: 'C', label: 'State C: Ride Booked' },
                { id: 'E', label: 'State E: Fleet Deck' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSimState(st.id as LifecycleState)}
                  className={`px-space-md py-1.5 rounded-full font-badge-pill text-badge-pill uppercase transition-all cursor-pointer flex items-center gap-1.5 ${
                    simState === st.id
                      ? 'bg-surface-container-high text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-pure-white'
                  }`}
                >
                  {simState === st.id && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
                  <span>{st.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {simState === 'B' && (
        <section className="p-space-xl rounded-2xl bg-surface-dark border border-primary/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <span className="font-badge-pill text-badge-pill text-primary uppercase">
              State B // Prospective Shortlist Mode
            </span>
            <h2 className="font-headline-md text-pure-white uppercase mt-1">
              2 Vehicles Saved in Your Configuration Shortlist
            </h2>
            <p className="text-sm text-telemetry-muted mt-1">
              Pulse S (Stealth Obsidian) &amp; Apex GT (Midnight Core) ready to test ride or
              reserve.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/vehicles/compare"
              className="px-5 py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
            >
              Compare Shortlist
            </Link>
            <Link
              href="/test-ride/book"
              className="px-5 py-2.5 rounded-full border border-brand-pink text-pure-white font-badge-pill text-badge-pill uppercase"
            >
              Book Trial
            </Link>
          </div>
        </section>
      )}

      {simState === 'C' && (
        <section className="p-space-xl rounded-2xl bg-surface-dark border border-brand-pink/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <span className="font-badge-pill text-badge-pill text-secondary uppercase">
              State C // Upcoming Dynamic Trial
            </span>
            <h2 className="font-headline-md text-pure-white uppercase mt-1">
              45-Min Trial Pass Active · #APX-GT-772
            </h2>
            <p className="text-sm text-telemetry-muted mt-1">
              Test-ride requests are confirmed by the Odisha team after location and slot review. Bring your driving licence and closed-toe shoes.
            </p>
          </div>
          <Link
            href="/test-ride/pass"
            className="px-6 py-3 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase"
          >
            Open Digital Pass
          </Link>
        </section>
      )}

      {simState === 'E' && (
        <section className="p-space-xl rounded-2xl bg-surface-dark border border-primary/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <span className="font-badge-pill text-badge-pill text-primary uppercase">
              State E // Multi-Vehicle Fleet Command
            </span>
            <h2 className="font-headline-md text-pure-white uppercase mt-1">
              2 Active Chassis Synchronized (Pulse S + Veloce Urban)
            </h2>
            <p className="text-sm text-telemetry-muted mt-1">
              Combined fleet health 99.1% · 0 active diagnostic faults.
            </p>
          </div>
          <Link
            href="/account/garage"
            className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
          >
            Open Fleet Command
          </Link>
        </section>
      )}

      {/* Primary Telemetry & Chassis Snapshot */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-stretch">
        <div className="lg:col-span-8 flex flex-col justify-between rounded-lg bg-surface-dark overflow-hidden relative min-h-[500px] shadow-xl border border-surface-border">
          <div className="p-space-lg flex flex-wrap items-start justify-between gap-space-md z-10 bg-gradient-to-b from-surface-dark/90 via-surface-dark/40 to-transparent">
            <div>
              <div className="flex items-center gap-space-xs mb-1">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <span className="font-badge-pill text-badge-pill uppercase text-primary tracking-widest">
                  Owner Cockpit Online
                </span>
              </div>
              <h2 className="font-headline-md text-headline-md text-pure-white uppercase">
                HEROINE Pulse S
              </h2>
              <p className="font-label-data text-label-data text-telemetry-muted">
                CYBER BLACK EDITION // REG: KA 01 EV 9042
              </p>
            </div>
            <div className="text-right">
              <span className="font-badge-pill text-badge-pill text-telemetry-muted uppercase block">
                VIN ENCRYPTED
              </span>
              <span className="font-label-data text-label-data text-pure-white font-mono">
                HRN-EV-2025-APEX-00942
              </span>
            </div>
          </div>

          <div className="absolute inset-0 z-0">
            <StitchImage
              src="/images/bespoke/asset_pulse_s_pavilion.png"
              alt="HEROINE Pulse S in concrete gallery pavilion"
              priority
              className="w-full h-full object-cover object-center opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-surface-dark via-transparent to-surface-dark/50" />
          </div>

          <div className="p-space-lg z-10 bg-surface-dark/85 backdrop-blur-md flex flex-col gap-space-md border-t border-surface-border">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-badge-pill text-badge-pill text-telemetry-muted uppercase flex items-center gap-1.5">
                <Icon name="lock_clock" className="text-[14px] text-primary" />
                AUTHENTICATED BLUETOOTH / 5G ENCLAVE (DEMO)
              </span>
              <span className="font-badge-pill text-badge-pill text-primary uppercase">
                SIGNAL: -42 dBm (EXCELLENT)
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-space-sm">
              <button
                type="button"
                onClick={() => setLocked((v) => !v)}
                className="flex items-center justify-center gap-space-xs px-space-md py-3 rounded-full bg-surface-container-high hover:bg-surface-bright text-pure-white font-badge-pill text-badge-pill uppercase transition-all cursor-pointer"
              >
                <Icon name={locked ? 'lock' : 'lock_open'} className="text-[18px] text-primary" />
                <span>{locked ? 'Chassis Locked' : 'Chassis Unlocked'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTrunkOpen((v) => !v)}
                className="flex items-center justify-center gap-space-xs px-space-md py-3 rounded-full bg-surface-container-high hover:bg-surface-bright text-pure-white font-badge-pill text-badge-pill uppercase transition-all cursor-pointer"
              >
                <Icon name="electric_scooter" className="text-[18px] text-secondary" />
                <span>{trunkOpen ? 'Trunk Open' : 'Pop Trunk'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSentryActive((v) => !v)}
                className="flex items-center justify-center gap-space-xs px-space-md py-3 rounded-full bg-surface-container-high hover:bg-surface-bright text-pure-white font-badge-pill text-badge-pill uppercase transition-all cursor-pointer"
              >
                <Icon name="radar" className="text-[18px] text-primary" />
                <span>{sentryActive ? 'Sentry Armed' : 'Ping Sentry'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPreConditioning((v) => !v)}
                className={`flex items-center justify-center gap-space-xs px-space-md py-3 rounded-full font-badge-pill text-badge-pill uppercase transition-all cursor-pointer font-bold ${
                  preConditioning
                    ? 'bg-secondary-container text-pure-white halo-pink'
                    : 'bg-primary hover:bg-primary-fixed text-deep-black halo-green'
                }`}
              >
                <Icon name="bolt" className="text-[18px]" />
                <span>{preConditioning ? 'Conditioning...' : 'Pre-Condition'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Battery Arc Gauge & Subsystem Matrix */}
        <div className="lg:col-span-4 flex flex-col justify-between gap-space-md rounded-lg bg-surface-dark p-space-lg shadow-xl relative overflow-hidden border border-surface-border">
          <div className="absolute -right-20 -top-20 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="font-badge-pill text-badge-pill uppercase text-telemetry-muted tracking-widest">
              Battery Pack Architecture
            </span>
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-badge-pill text-badge-pill">
              CELL BALANCED
            </span>
          </div>

          <div className="flex flex-col items-center justify-center py-space-sm relative">
            <div className="relative w-52 h-52 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120" aria-label="84% State of Charge">
                <circle
                  className="text-surface-container-high fill-none"
                  cx="60"
                  cy="60"
                  r="50"
                  stroke="currentColor"
                  strokeDasharray="314.15"
                  strokeDashoffset="62.83"
                  strokeLinecap="round"
                  strokeWidth="8"
                />
                <circle
                  className="text-primary fill-none"
                  cx="60"
                  cy="60"
                  r="50"
                  stroke="currentColor"
                  strokeDasharray="314.15"
                  strokeDashoffset="103.6"
                  strokeLinecap="round"
                  strokeWidth="8"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display-hero-mobile text-display-hero-mobile text-pure-white leading-none font-bold">
                  84<span className="font-headline-sm text-primary font-normal">%</span>
                </span>
                <span className="font-label-data text-label-data text-telemetry-muted uppercase mt-1">
                  State of Charge (SoC)
                </span>
                <span className="font-badge-pill text-badge-pill text-secondary mt-1">
                  HEROINE OS READY
                </span>
              </div>
            </div>

            <div className="w-full grid grid-cols-2 gap-space-sm mt-space-md text-center">
              <div className="p-space-sm rounded-lg bg-surface-container-lowest">
                <span className="font-label-data text-label-data text-telemetry-muted uppercase block">
                  Estimated Range
                </span>
                <span className="font-headline-md text-pure-white">
                  142 <span className="font-label-data text-primary">KM</span>
                </span>
                <span className="font-badge-pill text-[10px] text-telemetry-muted block">
                  Urban Dynamic Mode
                </span>
              </div>
              <div className="p-space-sm rounded-lg bg-surface-container-lowest">
                <span className="font-label-data text-label-data text-telemetry-muted uppercase block">
                  Battery Health
                </span>
                <span className="font-headline-md text-pure-white">
                  99.4<span className="font-label-data text-primary">%</span>
                </span>
                <span className="font-badge-pill text-[10px] text-primary block">
                  Optimal Balancing
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-space-xs pt-space-xs">
            <div className="flex items-center justify-between text-body-sm text-on-surface-variant">
              <span className="flex items-center gap-1.5">
                <Icon name="device_thermostat" className="text-[16px] text-telemetry-muted" />
                Inverter Core Temp
              </span>
              <span className="font-label-data text-pure-white font-mono">
                34.2 °C <span className="text-primary">(NOMINAL)</span>
              </span>
            </div>
            <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden">
              <div className="bg-primary h-full w-[42%]" />
            </div>
            <div className="flex items-center justify-between text-body-sm text-on-surface-variant pt-1">
              <span className="flex items-center gap-1.5">
                <Icon name="speed" className="text-[16px] text-telemetry-muted" />
                Pack Current Output
              </span>
              <span className="font-label-data text-pure-white font-mono">
                0.0 A <span className="text-telemetry-muted">(STANDBY)</span>
              </span>
            </div>
            <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden">
              <div className="bg-primary/40 h-full w-[5%]" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
