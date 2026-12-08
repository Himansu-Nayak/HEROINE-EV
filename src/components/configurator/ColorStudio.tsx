'use client';

import React from 'react';
import { StitchImage } from '@/components/ui/StitchImage';
import type { Vehicle, VehicleFinish } from '@/lib/configurator/types';

export function ColorStudioStage({
  vehicle,
  finish,
}: {
  vehicle: Vehicle;
  finish: VehicleFinish;
}) {
  return (
    <div className="relative rounded-2xl bg-pure-white border border-surface-border p-6 sm:p-8 flex flex-col items-center justify-center min-h-[300px] sm:min-h-[380px] overflow-hidden">
      <span aria-hidden="true" className="absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-primary/70 rounded-tl-sm" />
      <span aria-hidden="true" className="absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-brand-pink/70 rounded-tr-sm" />
      <span aria-hidden="true" className="absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-brand-pink/70 rounded-bl-sm" />
      <span aria-hidden="true" className="absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-primary/70 rounded-br-sm" />

      <div className="absolute top-4 left-5 right-5 flex items-center justify-between gap-2 pointer-events-none">
        <span className="px-2.5 py-1 rounded-full bg-deep-black/90 text-pure-white font-mono text-[10px] uppercase tracking-wider">
          {vehicle.name} · {finish.name}
        </span>
        <span className="px-2.5 py-1 rounded-full bg-surface-dark/90 text-primary font-mono text-[10px] uppercase">
          Official Studio Asset
        </span>
      </div>

      <StitchImage
        key={`${vehicle.id}-${finish.id}`}
        src={finish.image}
        alt={`${vehicle.name} in ${finish.name} finish`}
        priority
        className="max-h-64 sm:max-h-80 w-auto object-contain transition-opacity duration-200 mt-4"
      />
    </div>
  );
}

export function ColorStudioSelector({
  finishes,
  selectedFinishId,
  onSelectFinish,
}: {
  finishes: VehicleFinish[];
  selectedFinishId: string;
  onSelectFinish: (finishId: string) => void;
}) {
  const active = finishes.find((f) => f.id === selectedFinishId) ?? finishes[0];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-label-data text-xs uppercase text-telemetry-muted">
          03. Color Studio — Verified Finishes
        </span>
        <span className="font-mono text-xs text-pure-white">{active.name}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label="Select vehicle finish">
        {finishes.map((finish) => {
          const isSelected = finish.id === active.id;
          return (
            <button
              key={finish.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectFinish(finish.id)}
              className={`kml-regen-chip flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left cursor-pointer min-h-[44px] ${
                isSelected
                  ? 'bg-surface-container border-primary text-pure-white'
                  : 'bg-deep-black border-surface-border text-on-surface-variant hover:border-outline'
              }`}
            >
              <span
                className="w-4 h-4 rounded-full border border-pure-white/40 shrink-0"
                style={{ backgroundColor: finish.hex }}
              />
              <span className="font-body-sm text-xs font-medium truncate">{finish.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
