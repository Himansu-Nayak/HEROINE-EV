'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { FOOTER_COLUMNS } from '@/data/navigation';
import { Icon } from '@/components/ui/Icon';
import { Container } from '@/components/ui/Container';
import { MotionSignal } from '@/components/motion/MotionSignal';
import { MotionPauseControl } from '@/components/motion/MotionPauseControl';

export function ConsumerFooter() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setStatus('error');
      setFeedback('Enter an email address');
      return;
    }

    setStatus('loading');
    setFeedback('');

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatus('error');
        setFeedback(data.error || 'Subscription failed');
        return;
      }
      setStatus('success');
      setFeedback(data.message);
      setEmail('');
    } catch {
      setStatus('error');
      setFeedback('Network error — try again');
    }
  }

  return (
    <footer className="w-full bg-surface-container-lowest border-t border-surface-border text-on-surface-variant pt-space-2xl pb-space-xl">
      <Container>
        <div className="mb-space-xl pb-space-lg border-b border-surface-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-4 bg-pure-white rounded-xl px-4 py-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/brand/heroine-ev-logo.png"
              alt="HEROINE-EV — Odisha. Powered by Electric."
              width={204}
              height={185}
              loading="lazy"
              className="h-10 w-auto object-contain"
            />
          </div>
          <div className="inline-flex flex-wrap items-center gap-4 bg-pure-white rounded-xl px-4 py-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/brand/kampa-infra-logo.png"
              alt="Kampa Infra & Renewable Energy Developers Private Limited"
              width={1086}
              height={362}
              loading="lazy"
              className="h-8 w-auto object-contain"
            />
            <span className="h-6 w-px bg-black/15" aria-hidden="true" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/brand/kmmpl-logo.jpg"
              alt="KMMPL"
              width={255}
              height={413}
              loading="lazy"
              className="h-8 w-auto object-contain"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-gutter pb-space-2xl border-b border-surface-border">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title} className="flex flex-col gap-space-sm">
              <span className="font-label-data text-label-data uppercase tracking-wider text-pure-white mb-space-xs">
                {col.title}
              </span>
              {col.links.map((link) => (
                <Link
                  key={link.href + link.label}
                  href={link.href}
                  className="font-body-sm text-body-sm text-telemetry-muted hover:text-primary transition-colors py-0.5"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          ))}

          {/* Column 6: Newsletter */}
          <div className="flex flex-col gap-space-sm col-span-2 md:col-span-1">
            <span className="font-label-data text-label-data uppercase tracking-wider text-pure-white mb-space-xs">
              Newsletter
            </span>
            <div className="flex items-center gap-space-xs mb-space-xs">
              <MotionSignal accent="primary" size="sm" />
              <span className="font-badge-pill text-badge-pill uppercase text-primary">
                Odisha Updates
              </span>
            </div>
            <p className="font-body-sm text-body-sm text-telemetry-muted mb-space-xs">
              Odisha network updates and platform dispatches. No spam.
            </p>
            <form onSubmit={handleSubscribe} className="flex flex-col gap-space-xs" noValidate>
              <div className="flex items-center rounded-full bg-surface-dark border border-surface-border px-space-sm py-1.5 focus-within:border-primary">
                <label htmlFor="footer-newsletter-email" className="sr-only">
                  Email address for telemetry updates
                </label>
                <input
                  id="footer-newsletter-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email"
                  disabled={status === 'loading'}
                  className="bg-transparent text-pure-white placeholder-telemetry-muted font-body-sm text-body-sm w-full outline-none px-space-xs"
                />
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  aria-label="Subscribe to newsletter"
                  className="p-1.5 bg-primary text-on-primary rounded-full hover:bg-primary-fixed transition-colors flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Icon name={status === 'loading' ? 'hourglass_top' : 'arrow_forward'} className="text-[16px]" />
                </button>
              </div>
              {feedback && (
                <p
                  role="status"
                  className={`text-[11px] font-body-sm leading-snug ${
                    status === 'success' ? 'text-primary' : 'text-error'
                  }`}
                >
                  {feedback}
                </p>
              )}
            </form>
          </div>
        </div>

        <p className="font-body-sm text-body-sm text-telemetry-muted border-b border-surface-border py-space-md">
          400+ EV charging stations have been reported statewide across Odisha (606 installed
          public stations: 165 fast, 441 slow; PIB PRID=2204635, 16 Dec 2025). HEROINE-EV does not
          claim ownership or operation of independently reported stations; HEROINE-EV owned,
          partner, and planned station counts remain 0 verified pending documentary and live
          telemetry confirmation.
        </p>

        <div className="pt-space-lg flex flex-col md:flex-row items-center justify-between gap-gutter">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-space-md">
            <span className="font-label-data text-label-data text-telemetry-muted">
              © 2026 HEROINE-EV · KAMPA INFRA AND RENEWABLE ENERGY DEVELOPER PRIVATE LIMITED
            </span>
            <Link
              href="/privacy"
              className="font-label-data text-label-data text-telemetry-muted hover:text-pure-white transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="font-label-data text-label-data text-telemetry-muted hover:text-pure-white transition-colors"
            >
              Terms of Service
            </Link>
            <Link
              href="/compliance"
              className="font-label-data text-label-data text-telemetry-muted hover:text-pure-white transition-colors"
            >
              Compliance &amp; Certifications
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-space-sm sm:gap-space-md">
            <div className="flex items-center gap-space-sm text-telemetry-muted">
              <Link
                href="/technology"
                aria-label="Connected Hub"
                className="p-2 rounded-full hover:bg-surface-dark hover:text-pure-white transition-colors"
              >
                <Icon name="hub" className="text-[18px]" />
              </Link>
              <Link
                href="/vehicles/pulse-s"
                aria-label="Performance Telemetry"
                className="p-2 rounded-full hover:bg-surface-dark hover:text-pure-white transition-colors"
              >
                <Icon name="speed" className="text-[18px]" />
              </Link>
              <Link
                href="/newsroom"
                aria-label="Press & Share"
                className="p-2 rounded-full hover:bg-surface-dark hover:text-pure-white transition-colors"
              >
                <Icon name="share" className="text-[18px]" />
              </Link>
            </div>
            <MotionPauseControl />
            <div className="flex items-center gap-space-xs px-space-sm py-1 rounded-full border border-surface-border text-telemetry-muted font-badge-pill text-badge-pill uppercase">
              <Icon name="language" className="text-[14px]" />
              <span>Odisha · EN</span>
            </div>
          </div>
        </div>
      </Container>
    </footer>
  );
}
