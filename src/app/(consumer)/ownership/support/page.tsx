'use client';

import React, { useState } from 'react';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { supportTicketSchema } from '@/lib/validation';

const TOPICS = [
  { title: 'Battery Charging & Home Dock', desc: '15A socket requirements, LED charge indicators & thermal cooling.' },
  { title: 'HEROINE OS & Pairing (Roadmap)', desc: 'Phone-as-Key Bluetooth setup, NFC cards & guardian geofences planned for rollout - availability to be confirmed.' },
  { title: 'Registration & Subsidies', desc: 'RTO onboarding, HSRP plates & state incentive documentation.' },
  { title: 'Service & Warranty Claims', desc: 'Periodic inspection schedules and claim escalation.' },
];

export default function OwnershipSupportPage() {
  const [search, setSearch] = useState('');
  const [topic, setTopic] = useState(TOPICS[0].title);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [refId, setRefId] = useState<string | null>(null);

  const visibleTopics = TOPICS.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.desc.toLowerCase().includes(search.toLowerCase())
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const payload = { topic, fullName, email, message };
    const check = supportTicketSchema.safeParse(payload);
    if (!check.success) {
      setError(check.error.issues[0]?.message || 'Check your support message.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Failed to submit support request.');
        return;
      }
      setRefId(data.referenceId);
      setMessage('');
    } catch {
      setError('Network error submitting request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container>
        <div className="max-w-3xl mb-space-xl">
          <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
            Owner Support Centre &amp; Resources
          </span>
          <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase mt-1">
            How Can We Help?
          </h1>
          <input
            type="search"
            aria-label="Search support topics"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search battery charging, NFC pairing, manuals..."
            className="mt-6 w-full bg-surface-dark border border-surface-border rounded-full px-5 py-3 text-pure-white outline-none focus:border-primary"
          />
        </div>

        <h2 className="font-headline-md text-pure-white uppercase mb-space-md">
          Explore Support Topics
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter mb-space-2xl">
          {visibleTopics.map((t) => (
            <div key={t.title} className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border">
              <h3 className="font-headline-sm text-pure-white">{t.title}</h3>
              <p className="text-sm text-telemetry-muted mt-2">{t.desc}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
          <div className="lg:col-span-7 p-space-xl rounded-2xl bg-surface-dark border border-surface-border">
            <h2 className="font-headline-md text-pure-white uppercase mb-4">
              Contact, Complaint &amp; Feedback Hub
            </h2>
            {refId ? (
              <div className="space-y-4">
                <p className="text-primary font-mono text-sm">
                  Prototype Support Reference: {refId}
                </p>
                <p className="text-sm text-on-surface-variant">
                  Captured in prototype mode. Production CRM ticket integration is pending.
                </p>
                <button
                  type="button"
                  onClick={() => setRefId(null)}
                  className="px-5 py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <select
                  aria-label="Support Topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                >
                  {TOPICS.map((t) => (
                    <option key={t.title}>{t.title}</option>
                  ))}
                </select>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    aria-label="Full Name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                  />
                  <input
                    aria-label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                  />
                </div>
                <textarea
                  aria-label="Message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your question or feedback..."
                  className="w-full bg-surface-container-lowest border border-surface-border rounded-2xl px-4 py-3 text-pure-white outline-none focus:border-primary"
                />
                {error && (
                  <div role="alert" className="p-3 rounded-xl bg-error-container/40 border border-error text-error text-sm">
                    {error}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Submit Inquiry'}
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-4">
            <h2 className="font-headline-md text-pure-white uppercase">
              Digital Resource Centre
            </h2>
            <p className="text-xs text-telemetry-muted">
              Technical manuals and homologation PDFs awaiting final release package.
            </p>
            {[
              'Pulse S Owner Handbook (Draft v4.2)',
              'Home Dock Pro Wall Mounting Guide',
              'HyperDrive™ Cell Care & Storage Brief',
            ].map((doc) => (
              <div
                key={doc}
                className="p-4 rounded-xl bg-surface-container-lowest border border-surface-border flex items-center justify-between gap-3"
              >
                <span className="text-sm text-pure-white">{doc}</span>
                <span className="inline-flex items-center gap-1 text-xs font-badge-pill uppercase text-telemetry-muted">
                  <Icon name="schedule" className="text-[14px]" /> Coming Soon
                </span>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </div>
  );
}
