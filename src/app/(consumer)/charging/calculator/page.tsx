'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { calculateCommuteSavings, formatInr } from '@/lib/formatters';
import { Container } from '@/components/ui/Container';
import { TelemetryCounter } from '@/components/motion/TelemetryCounter';

export default function ChargingCalculatorPage() {
  const [dailyKm, setDailyKm] = useState(35);
  const [petrolPrice, setPetrolPrice] = useState(103);
  const [tariff, setTariff] = useState(7);

  const stats = calculateCommuteSavings(dailyKm, petrolPrice, tariff);
  const fullChargeCost = Math.round(3.94 * tariff);

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container>
        <div className="max-w-3xl mb-space-xl">
          <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
            Financial &amp; Energy Telemetry
          </span>
          <h1 className="font-display-hero text-[2.15rem] md:text-display-hero text-pure-white uppercase mt-1 leading-[1.05]">
            PRECISION CHARGING CALCULATOR &amp; ENERGY SIMULATOR.
          </h1>
          <p className="font-body-lg text-telemetry-muted mt-3">
            Compare annual petrol scooter operating burnout against HEROINE Pulse S domestic
            off-peak charging.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
          {/* Controls */}
          <div className="lg:col-span-6 p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-6">
            <div>
              <div className="flex justify-between mb-2">
                <label htmlFor="calc-km" className="font-label-data text-label-data uppercase text-pure-white">
                  Daily Commute Distance
                </label>
                <span className="font-headline-sm text-primary font-mono">{dailyKm} KM / day</span>
              </div>
              <input
                id="calc-km"
                type="range"
                min={10}
                max={120}
                step={5}
                value={dailyKm}
                onChange={(e) => setDailyKm(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <label htmlFor="calc-petrol" className="font-label-data text-label-data uppercase text-pure-white">
                  Local Petrol Price
                </label>
                <span className="font-headline-sm text-secondary font-mono">₹{petrolPrice} / L</span>
              </div>
              <input
                id="calc-petrol"
                type="range"
                min={85}
                max={125}
                step={1}
                value={petrolPrice}
                onChange={(e) => setPetrolPrice(Number(e.target.value))}
                className="w-full accent-brand-pink cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <label htmlFor="calc-tariff" className="font-label-data text-label-data uppercase text-pure-white">
                  Domestic Electricity Tariff
                </label>
                <span className="font-headline-sm text-primary font-mono">₹{tariff} / kWh</span>
              </div>
              <input
                id="calc-tariff"
                type="range"
                min={3}
                max={14}
                step={1}
                value={tariff}
                onChange={(e) => setTariff(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            <div className="p-4 rounded-xl bg-surface-container-lowest border border-surface-border flex justify-between items-center">
              <span className="text-xs font-label-data uppercase text-telemetry-muted">
                Full 3.94 kWh Dual-Pack Charge Cost
              </span>
              <span className="font-headline-sm text-primary font-mono">
                {formatInr(fullChargeCost)}
              </span>
            </div>
          </div>

          {/* Readouts */}
          <div className="lg:col-span-6 p-space-xl rounded-2xl bg-surface-dark border border-primary/30 flex flex-col justify-between gap-6">
            <div>
              <span className="font-badge-pill text-badge-pill text-secondary uppercase">
                HEROINE DUAL PACK VS. ICE SCOOTER BURNOUT
              </span>
              <h2 className="font-headline-md text-pure-white uppercase mt-2">
                <TelemetryCounter value={stats.fiveYearSavings} formatter={formatInr} />
              </h2>
              <p className="text-xs font-label-data uppercase text-telemetry-muted">
                Estimated 5-Year Cumulative Pocket Savings ({stats.annualKm.toLocaleString('en-IN')} km/yr)
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                <div className="p-4 rounded-xl bg-surface-container-lowest border border-surface-border">
                  <span className="text-xs uppercase text-telemetry-muted block">ICE 125cc Annual</span>
                  <span className="font-headline-md text-telemetry-muted line-through">
                    <TelemetryCounter value={stats.annualPetrol} formatter={(n) => `${formatInr(n)}/yr`} />
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-primary/10 border border-primary/30">
                  <span className="text-xs uppercase text-primary block">HEROINE Pulse S Annual</span>
                  <span className="font-headline-md text-primary font-bold">
                    <TelemetryCounter value={stats.annualEv} formatter={(n) => `${formatInr(n)}/yr`} />
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-surface-container-lowest border border-surface-border">
                  <span className="text-xs uppercase text-telemetry-muted block">3-Year Net Savings</span>
                  <span className="font-headline-sm text-secondary font-bold">
                    <TelemetryCounter value={stats.threeYearSavings} formatter={formatInr} />
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-surface-container-lowest border border-surface-border">
                  <span className="text-xs uppercase text-telemetry-muted block">Annual Tailpipe CO₂ Offset</span>
                  <span className="font-headline-sm text-primary font-bold">
                    <TelemetryCounter value={stats.co2SavedKg} suffix=" kg" />
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/pricing"
                className="flex-1 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase text-center"
              >
                Compare EMI vs Fuel Savings
              </Link>
              <Link
                href="/test-ride/book"
                className="px-6 py-3 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase"
              >
                Book Trial
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
