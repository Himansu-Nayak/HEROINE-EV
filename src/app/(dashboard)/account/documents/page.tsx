import React from 'react';
import Link from 'next/link';

export default function AccountDocumentsPage() {
  return (
    <div className="px-margin-mobile md:px-margin py-space-xl space-y-6">
      <div>
        <span className="font-badge-pill text-badge-pill text-primary uppercase">
          Owner Portal // Document Vault
        </span>
        <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
          Owner Documents
        </h1>
        <p className="text-sm text-telemetry-muted mt-1">
          Demo document placeholders. Live DigiLocker / DMS certificate sync requires backend
          authentication.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
        {[
          'Registration Certificate (Demo Placeholder)',
          'Battery Warranty Deed (Terms to be confirmed)',
          'Comprehensive EV Insurance Policy (Demo Placeholder)',
          'HEROINE OS Cryptographic Key Backup (Demo Placeholder)',
        ].map((doc) => (
          <div
            key={doc}
            className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border flex items-center justify-between gap-4"
          >
            <span className="text-sm text-pure-white">{doc}</span>
            <span className="font-badge-pill text-[10px] text-telemetry-muted uppercase">
              DEMO VAULT
            </span>
          </div>
        ))}
      </div>

      <Link
        href="/ownership/warranty"
        className="inline-block px-6 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary"
      >
        Open Warranty Portal
      </Link>
    </div>
  );
}
