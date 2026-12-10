'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  CONFIGURATOR_ACCESSORIES,
  CONFIGURATOR_VEHICLES,
  buildConfigurationSummary,
  clearConfigurationDraft,
  getDefaultConfiguration,
  loadSavedConfiguration,
  parseConfigFromSearchParams,
  saveConfigurationDraft,
  validateAndNormalizeConfiguration,
} from '@/lib/configurator/engine';
import type { VehicleConfiguration } from '@/lib/configurator/types';
import { Container } from '@/components/ui/Container';
import { TelemetryMetric } from '@/components/ui/TelemetryMetric';
import { ColorStudioSelector, ColorStudioStage } from '@/components/configurator/ColorStudio';
import { AccessoryStudio } from '@/components/configurator/AccessoryStudio';
import { SmartConfigurationSummary } from '@/components/configurator/SmartConfigurationSummary';
import { EnergyPath } from '@/components/motion/EnergyPath';
import { PrecisionAssembly } from '@/components/motion/PrecisionAssembly';

export function VehicleConfiguratorClient() {
  const searchParams = useSearchParams();
  const hasUrlConfig =
    Boolean(searchParams.get('model')) ||
    Boolean(searchParams.get('color')) ||
    Boolean(searchParams.get('acc'));

  const [config, setConfig] = useState<VehicleConfiguration>(() => {
    if (hasUrlConfig) {
      return parseConfigFromSearchParams(searchParams).configuration;
    }
    return getDefaultConfiguration();
  });

  const [warnings, setWarnings] = useState<string[]>(() => {
    if (hasUrlConfig) {
      return parseConfigFromSearchParams(searchParams).warnings;
    }
    return [];
  });

  const [engineeringTab, setEngineeringTab] = useState<'powertrain' | 'energy'>('powertrain');

  useEffect(() => {
    if (hasUrlConfig) return;
    const saved = loadSavedConfiguration();
    if (!saved) return;
    const raf = requestAnimationFrame(() => {
      setConfig(saved);
    });
    return () => cancelAnimationFrame(raf);
  }, [hasUrlConfig]);

  useEffect(() => {
    saveConfigurationDraft(config);
  }, [config]);

  const summary = useMemo(() => buildConfigurationSummary(config), [config]);
  const { vehicle, variant, finish } = summary.facts;

  function applyUpdate(next: Partial<VehicleConfiguration>) {
    const res = validateAndNormalizeConfiguration({ ...config, ...next });
    setConfig(res.configuration);
    setWarnings(res.warnings);
  }

  function handleModelChange(vehicleId: string) {
    const target = CONFIGURATOR_VEHICLES.find((v) => v.id === vehicleId) ?? CONFIGURATOR_VEHICLES[0];
    applyUpdate({
      vehicleId: target.id,
      variantId: target.variants[0].id,
      finishId: target.finishes[0].id,
      accessoryIds: config.accessoryIds,
    });
  }

  function handleToggleAccessory(accessoryId: string) {
    const exists = config.accessoryIds.includes(accessoryId);
    const nextIds = exists
      ? config.accessoryIds.filter((id) => id !== accessoryId)
      : [...config.accessoryIds, accessoryId];
    applyUpdate({ accessoryIds: nextIds });
  }

  function handleReset() {
    clearConfigurationDraft();
    setConfig(getDefaultConfiguration(vehicle.id));
    setWarnings([]);
  }

  return (
    <div className="flex flex-col w-full bg-deep-black">
      <section className="py-space-xl border-b border-surface-border">
        <Container>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-space-xl">
            <div>
              <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                Interactive Vehicle Architecture // Studio
              </span>
              <h1 className="font-display-hero text-[2.1rem] md:text-display-hero text-pure-white uppercase mt-1 leading-[1.05]">
                Configure Your HEROINE-EV
              </h1>
              <p className="font-body-md text-telemetry-muted mt-2 max-w-2xl">
                Select your chassis, verified finish, and compatible modular hardware. All
                selections carry directly into your non-payment allocation hold.
              </p>
            </div>
            <Link
              href="/vehicles/compare"
              className="kml-regen-chip inline-flex items-center gap-2 px-4 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-pure-white hover:border-primary shrink-0"
            >
              Compare Models
            </Link>
          </div>

          {warnings.length > 0 && (
            <div
              role="status"
              className="mb-space-lg p-3.5 rounded-xl bg-secondary-container/20 border border-secondary/40 text-xs text-secondary space-y-1"
            >
              {warnings.map((w) => (
                <div key={w}>{w}</div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-start">
            {/* LEFT: Vehicle Presentation & Engineering Explorer */}
            <div className="lg:col-span-7 space-y-space-lg">
              <ColorStudioStage vehicle={vehicle} finish={finish} />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter p-space-md rounded-2xl bg-surface-dark border border-surface-border">
                <TelemetryMetric value={vehicle.specs.acceleration} label="0-40 KM/H" accent="secondary" />
                <TelemetryMetric value={vehicle.specs.range} label="IDC Range" accent="primary" />
                <TelemetryMetric value={vehicle.specs.topSpeed} label="Top Velocity" />
                <TelemetryMetric value={vehicle.specs.weight} label="Kerb Weight" />
              </div>

              <div className="rounded-2xl bg-surface-dark border border-surface-border p-space-md space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-badge-pill text-[11px] uppercase tracking-widest text-primary">
                    Engineering Explorer
                  </span>
                  <div className="inline-flex rounded-full bg-deep-black border border-surface-border p-0.5" role="tablist" aria-label="Engineering explorer tabs">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={engineeringTab === 'powertrain'}
                      onClick={() => setEngineeringTab('powertrain')}
                      className={`px-3 py-1 rounded-full font-mono text-[10px] uppercase cursor-pointer ${
                        engineeringTab === 'powertrain'
                          ? 'bg-primary text-deep-black font-semibold'
                          : 'text-telemetry-muted hover:text-pure-white'
                      }`}
                    >
                      Chassis Stack
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={engineeringTab === 'energy'}
                      onClick={() => setEngineeringTab('energy')}
                      className={`px-3 py-1 rounded-full font-mono text-[10px] uppercase cursor-pointer ${
                        engineeringTab === 'energy'
                          ? 'bg-primary text-deep-black font-semibold'
                          : 'text-telemetry-muted hover:text-pure-white'
                      }`}
                    >
                      Energy Flow
                    </button>
                  </div>
                </div>

                {engineeringTab === 'powertrain' ? (
                  <PrecisionAssembly
                    title={`${vehicle.name} Verified Architecture`}
                    layers={[
                      {
                        id: 'chassis',
                        code: 'SPEC-01',
                        title: 'Powertrain Output',
                        spec: vehicle.specs.peakPower,
                        description: `${vehicle.specs.torque} · Drive Modes: ${vehicle.specs.driveModes.join(', ')}`,
                      },
                      {
                        id: 'battery',
                        code: 'SPEC-02',
                        title: 'Energy Storage',
                        spec: vehicle.specs.battery,
                        description: `Fast Dock Charge: ${vehicle.specs.chargingTime}`,
                      },
                      {
                        id: 'mass',
                        code: 'SPEC-03',
                        title: 'Kerb Mass & Range',
                        spec: vehicle.specs.weight,
                        description: `Certified IDC Range: ${vehicle.specs.range}`,
                      },
                    ]}
                  />
                ) : (
                  <EnergyPath mode="discharge" />
                )}
              </div>
            </div>

            {/* RIGHT: Configuration Controls */}
            <div className="lg:col-span-5 space-y-space-lg p-space-lg rounded-2xl bg-surface-dark border border-surface-border">
              {/* 01. Model Selector */}
              <div className="space-y-2.5">
                <span className="font-label-data text-xs uppercase text-telemetry-muted block">
                  01. Select Vehicle Model
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Select vehicle model">
                  {CONFIGURATOR_VEHICLES.map((v) => {
                    const selected = v.id === vehicle.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => handleModelChange(v.id)}
                        className={`kml-regen-chip p-3 rounded-xl border text-left cursor-pointer min-h-[44px] ${
                          selected
                            ? 'bg-primary text-deep-black border-primary'
                            : 'bg-deep-black border-surface-border text-pure-white hover:border-outline'
                        }`}
                      >
                        <div className="font-headline-sm text-sm uppercase font-bold">{v.name}</div>
                        <div
                          className={`font-mono text-[11px] mt-0.5 ${
                            selected ? 'text-deep-black/80' : 'text-primary'
                          }`}
                        >
                          {v.priceFormatted}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 02. Variant Selector */}
              <div className="space-y-2">
                <span className="font-label-data text-xs uppercase text-telemetry-muted block">
                  02. Verified Specification Trim
                </span>
                <div className="p-3 rounded-xl bg-deep-black border border-primary/50 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-headline-sm text-sm text-pure-white">{variant.name}</div>
                    <span className="font-mono text-[10px] text-primary uppercase">
                      {vehicle.availability.statusLabel}
                    </span>
                  </div>
                  <span className="font-mono text-sm text-pure-white font-semibold">
                    {variant.priceFormatted}
                  </span>
                </div>
              </div>

              {/* 03. Color Studio */}
              <ColorStudioSelector
                finishes={vehicle.finishes}
                selectedFinishId={finish.id}
                onSelectFinish={(finishId) => applyUpdate({ finishId })}
              />

              {/* 04. Accessory Studio */}
              <AccessoryStudio
                accessories={CONFIGURATOR_ACCESSORIES}
                vehicleId={vehicle.id}
                vehicleName={vehicle.name}
                selectedAccessoryIds={config.accessoryIds}
                onToggleAccessory={handleToggleAccessory}
              />
            </div>
          </div>
        </Container>
      </section>

      <SmartConfigurationSummary summary={summary} onReset={handleReset} />
    </div>
  );
}
