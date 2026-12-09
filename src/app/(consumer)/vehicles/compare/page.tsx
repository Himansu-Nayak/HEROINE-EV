'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { VEHICLES } from '@/data/vehicles';
import { Container } from '@/components/ui/Container';
import { StitchImage } from '@/components/ui/StitchImage';

export default function VehicleComparePage() {
  const [leftId, setLeftId] = useState('pulse-s');
  const [rightId, setRightId] = useState('apex-gt');
  const [highlightDiff, setHighlightDiff] = useState(true);

  const left = VEHICLES.find((v) => v.id === leftId) || VEHICLES[0];
  const right = VEHICLES.find((v) => v.id === rightId) || VEHICLES[1];

  const rows = [
    { label: 'Ex-Showroom Price', a: left.priceFormatted, b: right.priceFormatted },
    { label: 'Category', a: left.badge, b: right.badge },
    { label: '0–40 km/h Acceleration', a: left.specs.acceleration, b: right.specs.acceleration },
    { label: 'Certified IDC Range', a: left.specs.range, b: right.specs.range },
    { label: 'Top Velocity', a: left.specs.topSpeed, b: right.specs.topSpeed },
    { label: 'Battery Architecture', a: left.specs.battery, b: right.specs.battery },
    { label: 'Peak Motor Output', a: left.specs.peakPower, b: right.specs.peakPower },
    { label: 'Peak Wheel Torque', a: left.specs.torque, b: right.specs.torque },
    { label: 'Fast Dock Charge (0–80%)', a: left.specs.chargingTime, b: right.specs.chargingTime },
    { label: 'Kerb Weight', a: left.specs.weight, b: right.specs.weight },
    { label: 'Drive Modes', a: left.specs.driveModes.join(' · '), b: right.specs.driveModes.join(' · ') },
  ];

  return (
    <div className="flex flex-col w-full py-space-2xl bg-deep-black">
      <Container>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-space-xl">
          <div>
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              Side-By-Side Spec Matrix
            </span>
            <h1 className="font-headline-lg text-headline-lg-mobile md:text-display-hero text-pure-white uppercase mt-1">
              Compare HEROINE-EV Models
            </h1>
          </div>

          <label className="inline-flex items-center gap-3 cursor-pointer px-4 py-2 rounded-full bg-surface-dark border border-surface-border">
            <input
              type="checkbox"
              checked={highlightDiff}
              onChange={(e) => setHighlightDiff(e.target.checked)}
              className="accent-primary w-4 h-4"
            />
            <span className="font-label-data text-label-data uppercase text-pure-white">
              Highlight Differences
            </span>
          </label>
        </div>

        {/* Selector Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter mb-space-xl">
          {[
            { slot: 'Model A', value: leftId, setter: setLeftId, vehicle: left, accent: 'border-primary/40' },
            { slot: 'Model B', value: rightId, setter: setRightId, vehicle: right, accent: 'border-secondary/40' },
          ].map((item) => (
            <div
              key={item.slot}
              className={`rounded-2xl bg-surface-dark border ${item.accent} p-space-lg flex flex-col gap-4`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-badge-pill text-badge-pill uppercase text-telemetry-muted">
                  {item.slot}
                </span>
                <select
                  aria-label={`Select ${item.slot}`}
                  value={item.value}
                  onChange={(e) => item.setter(e.target.value)}
                  className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-1.5 text-sm font-label-data text-pure-white outline-none focus:border-primary"
                >
                  {VEHICLES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.priceFormatted})
                    </option>
                  ))}
                </select>
              </div>
              <div className="h-52 rounded-xl overflow-hidden bg-pure-white p-3 flex items-center justify-center">
                <StitchImage
                  src={item.vehicle.image}
                  alt={item.vehicle.alt}
                  className="max-h-44 w-auto object-contain"
                />
              </div>
              <div className="flex items-baseline justify-between">
                <h2 className="font-headline-md text-pure-white uppercase">{item.vehicle.name}</h2>
                <span className="font-headline-sm text-primary">{item.vehicle.priceFormatted}</span>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/vehicles/configure?model=${item.vehicle.id}`}
                  className="kml-cta-torque flex-1 py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase text-center"
                >
                  Configure {item.vehicle.name}
                </Link>
                <Link
                  href={`/test-ride/book?model=${item.vehicle.id}`}
                  className="px-4 py-2.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary"
                >
                  Test Ride
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Comparison Table */}
        <div className="rounded-2xl bg-surface-dark border border-surface-border overflow-hidden divide-y divide-surface-border">
          {rows.map((row) => {
            const isDiff = row.a !== row.b;
            return (
              <div
                key={row.label}
                className={`grid grid-cols-1 md:grid-cols-12 gap-3 p-space-md ${
                  highlightDiff && isDiff ? 'bg-primary/5' : ''
                }`}
              >
                <div className="md:col-span-4 font-label-data text-label-data uppercase text-telemetry-muted flex items-center gap-2">
                  <span>{row.label}</span>
                  {highlightDiff && isDiff && (
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" title="Spec differs" />
                  )}
                </div>
                <div className="md:col-span-4 font-body-md text-pure-white">{row.a}</div>
                <div className="md:col-span-4 font-body-md text-pure-white">{row.b}</div>
              </div>
            );
          })}
        </div>
      </Container>
    </div>
  );
}
