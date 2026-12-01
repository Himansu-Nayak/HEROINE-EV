'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';

interface FleetUnit {
  id: string;
  model: string;
  vin: string;
  reg: string;
  soc: number;
  rangeKm: number;
  image: string;
}

const INITIAL_FLEET: FleetUnit[] = [
  {
    id: 'unit-1',
    model: 'HEROINE Pulse S',
    vin: 'HRN-EV-2025-APEX-00942',
    reg: 'KA 01 EV 9042',
    soc: 84,
    rangeKm: 142,
    image: '/images/bespoke/asset_pulse_s_studio.png',
  },
  {
    id: 'unit-2',
    model: 'HEROINE Veloce Urban',
    vin: 'HRN-EV-2025-VEL-00418',
    reg: 'KA 03 EV 4118',
    soc: 96,
    rangeKm: 118,
    image: '/images/bespoke/asset_pulse_s_pavilion.png',
  },
];

export default function DigitalGaragePage() {
  const [fleet, setFleet] = useState<FleetUnit[]>(INITIAL_FLEET);
  const [newVin, setNewVin] = useState('');
  const [newModel, setNewModel] = useState('HEROINE Apex GT');
  const [statusMsg, setStatusMsg] = useState('');

  const handleProvision = (e: React.FormEvent) => {
    e.preventDefault();
    if (newVin.trim().length < 8) {
      setStatusMsg('Enter a valid 8+ character cryptographic VIN token.');
      return;
    }
    const unit: FleetUnit = {
      id: `unit-${Date.now()}`,
      model: newModel,
      vin: newVin.trim().toUpperCase(),
      reg: 'PROVISIONED (DEMO)',
      soc: 100,
      rangeKm: newModel.includes('Apex') ? 210 : 165,
      image: '/images/stitch/03-futuristic-black-and-crimson-electri-25a5e882.jpg',
    };
    setFleet((prev) => [...prev, unit]);
    setNewVin('');
    setStatusMsg(`Cryptographic VIN ${unit.vin} provisioned to Demo Fleet.`);
  };

  return (
    <div className="flex flex-col w-full px-margin-mobile md:px-margin py-space-xl gap-space-2xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
            Connected Fleet Telemetry // Verified Demo
          </span>
          <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
            DIGITAL GARAGE // FLEET COMMAND
          </h1>
        </div>
        <Link
          href="/ownership/service/book"
          className="px-5 py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
        >
          Schedule Fleet Service
        </Link>
      </div>

      {/* Active Vehicles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
        {fleet.map((unit) => (
          <article
            key={unit.id}
            className="rounded-2xl bg-surface-dark border border-surface-border overflow-hidden flex flex-col"
          >
            <div className="h-56 bg-surface-container-lowest relative">
              <StitchImage src={unit.image} alt={unit.model} className="w-full h-full object-cover" />
              <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-surface-dark/90 border border-primary/40 text-primary font-badge-pill text-[10px] uppercase">
                ONLINE · {unit.soc}% SOC
              </span>
            </div>
            <div className="p-space-lg space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-headline-md text-pure-white uppercase">{unit.model}</h2>
                <span className="font-mono text-xs text-primary">{unit.reg}</span>
              </div>
              <p className="font-mono text-xs text-telemetry-muted">VIN: {unit.vin}</p>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-surface-border">
                <div className="p-3 rounded-xl bg-surface-container-lowest">
                  <span className="text-[10px] uppercase text-telemetry-muted block">Est. Range</span>
                  <span className="font-headline-sm text-primary">{unit.rangeKm} km</span>
                </div>
                <div className="p-3 rounded-xl bg-surface-container-lowest">
                  <span className="text-[10px] uppercase text-telemetry-muted block">Cell State</span>
                  <span className="font-headline-sm text-pure-white">Balanced</span>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Register New Vehicle to Fleet */}
      <section className="p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-4">
        <div className="flex items-center gap-2 text-primary">
          <Icon name="verified_user" className="text-[20px]" />
          <span className="font-badge-pill text-badge-pill uppercase">
            FIPS 140-3 Style Demo Provisioning
          </span>
        </div>
        <h2 className="font-headline-md text-pure-white uppercase">
          Register New Vehicle to Fleet
        </h2>
        <form onSubmit={handleProvision} className="flex flex-col md:flex-row gap-3">
          <select
            aria-label="Vehicle Model"
            value={newModel}
            onChange={(e) => setNewModel(e.target.value)}
            className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
          >
            <option>HEROINE Pulse S</option>
            <option>HEROINE Apex GT</option>
            <option>HEROINE Veloce Urban</option>
          </select>
          <input
            aria-label="Cryptographic VIN"
            type="text"
            value={newVin}
            onChange={(e) => setNewVin(e.target.value)}
            placeholder="Enter Chassis VIN (e.g. HRN-EV-2026-APEX-104)"
            className="flex-1 bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
          />
          <button
            type="submit"
            className="px-6 py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
          >
            Provision VIN
          </button>
        </form>
        {statusMsg && <p className="text-xs font-mono text-primary">{statusMsg}</p>}
      </section>
    </div>
  );
}
