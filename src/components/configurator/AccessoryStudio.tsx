'use client';

import React from 'react';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import type { VehicleAccessory } from '@/lib/configurator/types';

export function AccessoryStudio({
  accessories,
  vehicleId,
  vehicleName,
  selectedAccessoryIds,
  onToggleAccessory,
}: {
  accessories: VehicleAccessory[];
  vehicleId: string;
  vehicleName: string;
  selectedAccessoryIds: string[];
  onToggleAccessory: (accessoryId: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-label-data text-xs uppercase text-telemetry-muted">
          04. Accessory Studio — Compatibility Checked
        </span>
        <span className="font-mono text-[11px] text-secondary">
          {selectedAccessoryIds.length} Selected
        </span>
      </div>

      <div className="space-y-2.5">
        {accessories.map((acc) => {
          const compatible = acc.compatibleVehicleIds.includes(vehicleId);
          const selected = compatible && selectedAccessoryIds.includes(acc.id);

          return (
            <div
              key={acc.id}
              className={`rounded-xl border p-3 transition-colors ${
                !compatible
                  ? 'bg-deep-black/60 border-surface-border/60 opacity-60'
                  : selected
                    ? 'bg-surface-container border-primary'
                    : 'bg-deep-black border-surface-border hover:border-outline'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="w-14 h-14 rounded-lg overflow-hidden border border-surface-border shrink-0 bg-surface-dark">
                  <StitchImage
                    src={acc.image}
                    alt={acc.alt}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] text-primary uppercase block">
                        {acc.badge}
                      </span>
                      <h4 className="font-headline-sm text-sm text-pure-white">{acc.name}</h4>
                    </div>
                    <button
                      type="button"
                      disabled={!compatible}
                      aria-pressed={selected}
                      aria-label={
                        !compatible
                          ? `${acc.name} incompatible with ${vehicleName}`
                          : selected
                            ? `Remove ${acc.name}`
                            : `Add ${acc.name}`
                      }
                      onClick={() => compatible && onToggleAccessory(acc.id)}
                      className={`kml-regen-chip px-3 py-1.5 rounded-full font-badge-pill text-[10px] uppercase shrink-0 min-h-[36px] ${
                        !compatible
                          ? 'bg-surface-dark text-telemetry-muted border border-surface-border cursor-not-allowed'
                          : selected
                            ? 'bg-primary text-deep-black cursor-pointer font-bold'
                            : 'bg-surface-dark text-pure-white border border-surface-border hover:border-primary cursor-pointer'
                      }`}
                    >
                      {!compatible ? 'Incompatible' : selected ? 'Added' : 'Add'}
                    </button>
                  </div>
                  <p className="font-body-sm text-xs text-telemetry-muted mt-1 line-clamp-2">
                    {acc.description}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11px]">
                    <span className="font-mono text-secondary">{acc.priceFormatted}</span>
                    <span className="inline-flex items-center gap-1 text-telemetry-muted">
                      <Icon
                        name={compatible ? 'check_circle' : 'block'}
                        className={`text-[13px] ${compatible ? 'text-primary' : 'text-red-400'}`}
                      />
                      {compatible ? acc.compatibilityNote : `Not compatible with ${vehicleName}`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
