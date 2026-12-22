'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { fetchDealers, submitInquiry, type DealerView } from '@/lib/api/endpoints/business';
import { Container } from '@/components/ui/Container';
import { phoneRegex } from '@/lib/validation';

const INQUIRY_TOPICS = [
  'Vehicle Inquiry',
  'Test Ride Assistance',
  'Dealership & Studio Info',
  'Reservation & Delivery Timeline',
  'Fleet & Corporate Inquiry',
];

function InquiryFormContent() {
  const searchParams = useSearchParams();
  const initialTopic = searchParams.get('topic') || INQUIRY_TOPICS[0];
  const initialCity = searchParams.get('city') || '';

  const [dealers, setDealers] = useState<DealerView[]>([]);
  const [topic, setTopic] = useState(initialTopic);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState(initialCity);
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<{
    leadId: string;
    status: string;
    createdAt: string;
  } | null>(null);

  useEffect(() => {
    fetchDealers().then(setDealers).catch(() => {});
  }, []);

  const cities = Array.from(new Set(dealers.map((d) => d.city)));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || receipt) return;
    setError('');

    if (fullName.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (phone.trim() && !phoneRegex.test(phone.trim())) {
      setError('Enter a valid 10-digit Indian mobile number (or leave blank).');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please provide at least 10 characters in your inquiry message.');
      return;
    }
    if (!consent) {
      setError('Please confirm consent so our studio team can contact you.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitInquiry({
        topic: topic.trim(),
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        city: city.trim() || undefined,
        message: message.trim(),
      });
      setReceipt(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit inquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container className="max-w-4xl">
        <div className="mb-space-xl">
          <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
            Concierge &amp; CRM // Direct Inquiry
          </span>
          <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase mt-1">
            Connect With HEROINE-EV
          </h1>
          <p className="font-body-lg text-on-surface-variant mt-2 max-w-2xl">
            Ask about vehicle specifications, studio visits, or delivery timelines. Your inquiry is recorded directly in our CRM pipeline.
          </p>
        </div>

        {receipt ? (
          <div role="status" className="p-space-xl rounded-2xl bg-surface-dark border border-primary space-y-5">
            <span className="inline-block px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-primary font-badge-pill text-badge-pill uppercase">
              Inquiry Recorded · Status: {receipt.status}
            </span>
            <h2 className="font-headline-lg text-pure-white uppercase">Thank You, {fullName}</h2>
            <p className="text-sm text-on-surface-variant">
              Reference ID: <span className="font-mono text-primary">{receipt.leadId}</span>
            </p>
            <p className="text-xs text-telemetry-muted">
              A notification event has been queued for follow-up. Delivery to external email providers is currently queued in our outbox.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/test-ride/book"
                className="px-6 py-3 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase"
              >
                Book a Test Ride
              </Link>
              <Link
                href="/dealers"
                className="px-6 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary"
              >
                Explore Odisha Network
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-5">
            {error && (
              <div role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="inq-topic" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                  Inquiry Topic *
                </label>
                <select
                  id="inq-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                >
                  {!INQUIRY_TOPICS.includes(topic) && <option value={topic}>{topic}</option>}
                  {INQUIRY_TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="inq-city" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                  Preferred City
                </label>
                <input
                  id="inq-city"
                  list="dealer-cities"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bhubaneswar, Cuttack, Rourkela, Sambalpur, Puri..."
                  className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                />
                <datalist id="dealer-cities">
                  {cities.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="inq-name" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                  Full Name *
                </label>
                <input
                  id="inq-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Mehta"
                  className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label htmlFor="inq-email" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                  Email Address *
                </label>
                <input
                  id="inq-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rider@example.com"
                  className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="inq-phone" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                  Mobile Number (Optional)
                </label>
                <input
                  id="inq-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="inq-message" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                  Message * (Min 10 characters)
                </label>
                <textarea
                  id="inq-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your questions about vehicles, test rides, or Odisha network appointments..."
                  className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm outline-none focus:border-primary"
                />
              </div>
            </div>

            <label className="flex items-start gap-3 text-xs text-on-surface-variant cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 accent-primary"
              />
              <span>
                I consent to HEROINE-EV storing my inquiry details to respond to this request.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="px-8 py-3.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Submitting Inquiry...' : 'Submit Inquiry'}
            </button>
          </form>
        )}
      </Container>
    </div>
  );
}

export default function ContactInquiryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] bg-deep-black py-space-2xl px-margin-mobile md:px-margin">
          <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase">
            Direct Concierge Inquiry
          </h1>
        </div>
      }
    >
      <InquiryFormContent />
    </Suspense>
  );
}
