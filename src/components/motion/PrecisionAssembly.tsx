'use client';

import React, { useState } from 'react';
import { Icon } from '@/components/ui/Icon';

export interface AssemblyLayer {
  id: string;
  code: string;
  title: string;
  spec: string;
  description: string;
}

export function PrecisionAssembly({
  title,
  layers,
  className = '',
}: {
  title: string;
  layers: AssemblyLayer[];
  className?: string;
}) {
  const [activeId, setActiveId] = useState(layers[0]?.id ?? '');
  const [exploded, setExploded] = useState(false);
  const activeLayer = layers.find((l) => l.id === activeId) ?? layers[0];

  return (
    <div className={`rounded-xl bg-surface-dark border border-surface-border p-space-md ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-space-md">
        <div>
          <span className="font-badge-pill text-[10px] uppercase tracking-widest text-secondary">
            KML Precision Assembly
          </span>
          <h3 className="font-headline-sm text-base text-pure-white uppercase mt-0.5">{title}</h3>
        </div>
        <button
          type="button"
          onClick={() => setExploded((prev) => !prev)}
          aria-pressed={exploded}
          className="kml-regen-chip inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-surface-border bg-deep-black hover:border-primary text-[11px] font-mono uppercase text-on-surface-variant hover:text-pure-white cursor-pointer"
        >
          <Icon name={exploded ? 'compress' : 'layers'} className="text-[14px] text-primary" />
          <span>{exploded ? 'Align Stack' : 'Separate Layers'}</span>
        </button>
      </div>

      <div className={`grid grid-cols-1 sm:grid-cols-3 transition-all duration-300 ${exploded ? 'gap-4' : 'gap-2'}`}>
        {layers.map((layer, index) => {
          const isSelected = layer.id === activeId;
          return (
            <button
              key={layer.id}
              type="button"
              onClick={() => setActiveId(layer.id)}
              aria-pressed={isSelected}
              className={`kml-card-precision text-left rounded-lg p-3 border cursor-pointer ${
                isSelected
                  ? 'bg-surface-container border-primary text-pure-white'
                  : 'bg-deep-black border-surface-border text-on-surface-variant hover:border-outline'
              }`}
              style={{
                transform: exploded ? `translate3d(0, ${index % 2 === 0 ? -4 : 4}px, 0)` : undefined,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] text-primary uppercase">{layer.code}</span>
                <span className="font-mono text-[10px] text-telemetry-muted">{layer.spec}</span>
              </div>
              <div className="font-headline-sm text-sm text-pure-white mt-1">{layer.title}</div>
            </button>
          );
        })}
      </div>

      {activeLayer && (
        <div className="mt-3 pt-3 border-t border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="font-body-sm text-xs text-on-surface-variant">{activeLayer.description}</p>
          <span className="font-mono text-xs text-secondary shrink-0">{activeLayer.spec}</span>
        </div>
      )}
    </div>
  );
}
