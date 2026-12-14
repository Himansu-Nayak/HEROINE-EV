'use client';

import React, { useState } from 'react';
import { useMotion } from '@/components/motion/MotionProvider';

type EnergyNodeId = 'pack-a' | 'pack-b' | 'inverter' | 'hub-motor' | 'regen';

interface EnergyNodeInfo {
  id: EnergyNodeId;
  label: string;
  metric: string;
  detail: string;
}

const ENERGY_NODES: Record<EnergyNodeId, EnergyNodeInfo> = {
  'pack-a': {
    id: 'pack-a',
    label: 'HyperDrive™ Cell A',
    metric: '1.97 kWh · IP67',
    detail: 'Primary swappable lithium-ion module with active thermal balancing.',
  },
  'pack-b': {
    id: 'pack-b',
    label: 'HyperDrive™ Cell B',
    metric: '1.97 kWh · 90s Swap',
    detail: 'Parallel dual-pack module enabling 3.94 kWh combined architecture.',
  },
  inverter: {
    id: 'inverter',
    label: 'Vector Drive Controller',
    metric: '94% Efficiency',
    detail: 'High-frequency FOC inverter modulating peak torque delivery.',
  },
  'hub-motor': {
    id: 'hub-motor',
    label: 'PMSM Drive Unit',
    metric: '11 kW · 32 Nm',
    detail: 'Direct-response electric propulsion delivering 0–40 km/h in 2.6s.',
  },
  regen: {
    id: 'regen',
    label: 'Regenerative Loop',
    metric: 'Up to 18% Recovery',
    detail: 'Deceleration energy routes back through the controller into both cells.',
  },
};

export function EnergyPath({
  mode = 'discharge',
  className = '',
}: {
  mode?: 'discharge' | 'charge' | 'regen';
  className?: string;
}) {
  const { isMotionDisabled } = useMotion();
  const [selected, setSelected] = useState<EnergyNodeId>('inverter');
  const [activeMode, setActiveMode] = useState<'discharge' | 'charge' | 'regen'>(mode);
  const info = ENERGY_NODES[selected];

  const strokeColor =
    activeMode === 'regen' ? '#F04491' : activeMode === 'charge' ? '#60DD9C' : '#16A66A';

  return (
    <div
      data-kml-active={!isMotionDisabled ? 'true' : 'false'}
      className={`rounded-xl bg-surface-dark border border-surface-border p-4 sm:p-5 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <span className="font-badge-pill text-[10px] uppercase tracking-widest text-primary">
            KML Energy Conduction · Illustrative Schematic
          </span>
          <h3 className="font-headline-sm text-base text-pure-white uppercase mt-0.5">
            HyperDrive™ Dual-Cell Power Bus
          </h3>
        </div>
        <div className="inline-flex rounded-full bg-deep-black border border-surface-border p-0.5" role="group" aria-label="Power flow mode">
          {(
            [
              { id: 'discharge', label: 'Drive' },
              { id: 'charge', label: 'SuperGrid' },
              { id: 'regen', label: 'Regen' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveMode(m.id)}
              aria-pressed={activeMode === m.id}
              className={`kml-regen-chip px-2.5 py-1 rounded-full font-mono text-[10px] uppercase cursor-pointer ${
                activeMode === m.id
                  ? m.id === 'regen'
                    ? 'bg-secondary-container text-pure-white'
                    : 'bg-primary text-deep-black font-semibold'
                  : 'text-telemetry-muted hover:text-pure-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <svg
        viewBox="0 0 640 160"
        className="w-full h-auto block"
        role="group"
        aria-label="Interactive HyperDrive dual-battery energy conduction schematic"
      >
        {/* Base circuit bus */}
        <path
          d="M 96 42 L 250 42 L 320 80 L 450 80 L 548 80"
          fill="none"
          stroke="#242424"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M 96 118 L 250 118 L 320 80"
          fill="none"
          stroke="#242424"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M 548 118 C 460 148, 220 148, 96 118"
          fill="none"
          stroke="#242424"
          strokeWidth="2.5"
          strokeDasharray="4 6"
        />

        {/* Active conduction trace */}
        <path
          d="M 96 42 L 250 42 L 320 80 L 548 80"
          fill="none"
          stroke={strokeColor}
          strokeWidth="3"
          strokeLinecap="round"
          className={isMotionDisabled ? '' : 'kml-energy-flow-loop'}
        />
        <path
          d="M 96 118 L 250 118 L 320 80"
          fill="none"
          stroke={strokeColor}
          strokeWidth="3"
          strokeLinecap="round"
          className={isMotionDisabled ? '' : 'kml-energy-flow-loop'}
        />
        {activeMode === 'regen' && (
          <path
            d="M 548 118 C 460 148, 220 148, 96 118"
            fill="none"
            stroke="#F04491"
            strokeWidth="2.5"
            strokeLinecap="round"
            className={isMotionDisabled ? '' : 'kml-energy-flow-loop'}
          />
        )}

        {/* Interactive Nodes */}
        {[
          { id: 'pack-a' as const, x: 24, y: 20, w: 120, h: 44, title: 'CELL A' },
          { id: 'pack-b' as const, x: 24, y: 96, w: 120, h: 44, title: 'CELL B' },
          { id: 'inverter' as const, x: 256, y: 56, w: 128, h: 48, title: 'VECTOR FOC' },
          { id: 'hub-motor' as const, x: 484, y: 56, w: 132, h: 48, title: '11kW MOTOR' },
        ].map((node) => {
          const isActive = selected === node.id;
          return (
            <g
              key={node.id}
              onClick={() => setSelected(node.id)}
              className="cursor-pointer"
              tabIndex={0}
              role="button"
              aria-pressed={isActive}
              aria-label={`Inspect ${ENERGY_NODES[node.id].label}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelected(node.id);
                }
              }}
            >
              <rect
                x={node.x}
                y={node.y}
                width={node.w}
                height={node.h}
                rx="8"
                fill={isActive ? '#1C1B1B' : '#111111'}
                stroke={isActive ? strokeColor : '#353534'}
                strokeWidth={isActive ? '2' : '1.2'}
              />
              <text
                x={node.x + node.w / 2}
                y={node.y + node.h / 2 + 4}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="11"
                fontFamily="monospace"
                fontWeight="600"
              >
                {node.title}
              </text>
            </g>
          );
        })}

        {/* Regen tap button node */}
        <g
          onClick={() => {
            setSelected('regen');
            setActiveMode('regen');
          }}
          className="cursor-pointer"
          tabIndex={0}
          role="button"
          aria-pressed={selected === 'regen'}
          aria-label="Inspect Regenerative Loop"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSelected('regen');
              setActiveMode('regen');
            }
          }}
        >
          <rect
            x={268}
            y={122}
            width={104}
            height={26}
            rx="13"
            fill={selected === 'regen' ? '#3E001F' : '#111111'}
            stroke={selected === 'regen' ? '#F04491' : '#353534'}
            strokeWidth="1.2"
          />
          <text
            x={320}
            y={139}
            textAnchor="middle"
            fill="#FFB0CA"
            fontSize="10"
            fontFamily="monospace"
            fontWeight="600"
          >
            REGEN BUS
          </text>
        </g>
      </svg>

      <div className="mt-3 pt-3 border-t border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="font-mono text-xs text-pure-white font-semibold">{info.label}</span>
          <p className="font-body-sm text-xs text-on-surface-variant mt-0.5">{info.detail}</p>
        </div>
        <span className="font-mono text-xs text-primary shrink-0">{info.metric}</span>
      </div>
    </div>
  );
}
