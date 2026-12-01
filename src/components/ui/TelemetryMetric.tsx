import React from 'react';

export function TelemetryMetric({
  value,
  unit,
  label,
  accent = 'neutral',
}: {
  value: string;
  unit?: string;
  label: string;
  accent?: 'primary' | 'secondary' | 'neutral';
}) {
  const borderClass =
    accent === 'secondary'
      ? 'border-brand-pink'
      : accent === 'primary'
        ? 'border-primary'
        : 'border-surface-border';

  const textClass =
    accent === 'secondary'
      ? 'text-secondary'
      : accent === 'primary'
        ? 'text-primary'
        : 'text-pure-white';

  return (
    <div className={`flex flex-col border-l-2 ${borderClass} pl-space-sm`}>
      <div className={`font-display-hero text-[1.75rem] md:text-headline-lg font-semibold leading-none ${textClass}`}>
        {value}
        {unit && (
          <span className="font-label-data text-label-data text-telemetry-muted ml-1.5 uppercase">
            {unit}
          </span>
        )}
      </div>
      <span className="font-label-data text-label-data uppercase text-telemetry-muted mt-1.5">
        {label}
      </span>
    </div>
  );
}
