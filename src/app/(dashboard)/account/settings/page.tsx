'use client';

import React, { useState } from 'react';

export default function AccountSettingsPage() {
  const [stripLocation, setStripLocation] = useState(true);
  const [otaAutoInstall, setOtaAutoInstall] = useState(true);
  const [sentryAlerts, setSentryAlerts] = useState(true);
  const [savedNotice, setSavedNotice] = useState('');

  return (
    <div className="px-margin-mobile md:px-margin py-space-xl space-y-6 max-w-3xl">
      <div>
        <span className="font-badge-pill text-badge-pill text-primary uppercase">
          Aura Portal // Data Sovereignty
        </span>
        <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
          Telemetry &amp; Security Settings
        </h1>
      </div>

      <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-5">
        {[
          {
            label: 'Zero-Tracking GPS Stripping',
            desc: 'Strip location coordinates before performance telemetry syncs to Synapse Cloud.',
            val: stripLocation,
            set: setStripLocation,
          },
          {
            label: 'Over-the-Air (OTA) Firmware Pre-Stage',
            desc: 'Download verified Synapse OS packages while docked on Wi-Fi.',
            val: otaAutoInstall,
            set: setOtaAutoInstall,
          },
          {
            label: 'Guardian Gyroscope Tamper Alerts',
            desc: 'Notify paired mobile key when unauthorized chassis tilt is detected.',
            val: sentryAlerts,
            set: setSentryAlerts,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between gap-4 pb-4 border-b border-surface-border last:border-0 last:pb-0"
          >
            <div>
              <h2 className="font-headline-sm text-sm text-pure-white">{item.label}</h2>
              <p className="text-xs text-telemetry-muted mt-1">{item.desc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={item.val}
              onClick={() => {
                item.set(!item.val);
                setSavedNotice('Preference updated in local prototype session.');
              }}
              className={`w-[52px] h-[28px] rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                item.val ? 'bg-primary-container' : 'bg-surface-border'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full transition-transform ${
                  item.val ? 'translate-x-6 bg-pure-white' : 'translate-x-0 bg-telemetry-muted'
                }`}
              />
            </button>
          </div>
        ))}
      </div>

      {savedNotice && <p className="text-xs font-mono text-primary">{savedNotice}</p>}
    </div>
  );
}
