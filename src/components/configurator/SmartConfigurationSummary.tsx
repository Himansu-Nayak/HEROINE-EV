'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { formatInr } from '@/lib/formatters';
import { serializeConfigToSearchParams } from '@/lib/configurator/engine';
import type { VehicleConfigurationSummary } from '@/lib/configurator/types';
import { TelemetryCounter } from '@/components/motion/TelemetryCounter';
import { Icon } from '@/components/ui/Icon';

export function SmartConfigurationSummary({
  summary,
  onReset,
}: {
  summary: VehicleConfigurationSummary;
  onReset: () => void;
}) {
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'url'>('idle');

  const query = serializeConfigToSearchParams(summary.selections).toString();
  const reserveHref = `/reserve?${query}`;

  async function handleShare() {
    if (typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/vehicles/configure?${query}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareState('copied');
      window.setTimeout(() => setShareState('idle'), 2500);
    } catch {
      window.history.replaceState(null, '', `/vehicles/configure?${query}`);
      setShareState('url');
      window.setTimeout(() => setShareState('idle'), 2500);
    }
  }

  return (
    <section
      aria-label="Configuration Summary"
      className="relative lg:sticky lg:bottom-0 z-30 w-full bg-[#111111]/95 backdrop-blur-xl border-t border-surface-border py-4"
    >
      <div className="max-w-[1440px] mx-auto px-margin-mobile lg:px-margin flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div>
            <span className="font-mono text-[10px] uppercase text-primary block">
              Config ID: {summary.configRef}
            </span>
            <div className="font-headline-sm text-base text-pure-white uppercase">
              {summary.facts.vehicle.name} · {summary.facts.finish.name}
            </div>
            <span className="font-body-sm text-xs text-telemetry-muted">
              {summary.facts.accessories.length} accessory module
              {summary.facts.accessories.length === 1 ? '' : 's'} attached
            </span>
          </div>

          <div className="border-l border-surface-border pl-4">
            <span className="font-label-data text-[10px] uppercase text-telemetry-muted block">
              Verified Ex-Showroom Base
            </span>
            <span className="font-headline-md text-xl text-primary font-bold">
              <TelemetryCounter value={summary.facts.verifiedBasePriceInr} formatter={formatInr} />
            </span>
            <span className="block font-mono text-[10px] text-telemetry-muted">
              Est. EMI {summary.estimates.indicativeEmiMonthly} (Indicative)
            </span>
          </div>

          {summary.unverified.quotationRequired && (
            <div className="px-3 py-1.5 rounded-lg bg-secondary-container/25 border border-secondary/40 text-xs text-secondary max-w-xs">
              Final quotation required for selected accessories (pricing TBA).
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onReset}
            className="kml-regen-chip px-4 py-2.5 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-telemetry-muted hover:text-pure-white hover:border-outline cursor-pointer min-h-[44px]"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="kml-regen-chip inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-pure-white hover:border-primary cursor-pointer min-h-[44px]"
          >
            <Icon
              name={shareState === 'copied' ? 'check' : shareState === 'url' ? 'link' : 'share'}
              className="text-[15px] text-primary"
            />
            <span>
              {shareState === 'copied'
                ? 'Link Copied'
                : shareState === 'url'
                  ? 'Link in URL'
                  : 'Share Config'}
            </span>
          </button>
          <Link
            href={reserveHref}
            className="kml-cta-torque inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-secondary-container hover:bg-brand-pink text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest halo-pink min-h-[44px]"
          >
            <span>Continue to Reservation</span>
            <Icon name="arrow_forward" className="text-[16px]" />
          </Link>
        </div>
      </div>
    </section>
  );
}
