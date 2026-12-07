'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { fetchTestRideByPassCode, type TestRideView } from '@/lib/api/endpoints/business';
import { Container } from '@/components/ui/Container';

function TestRidePassContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get('code') || '';

  const [lookupCode, setLookupCode] = useState(initialCode);
  const [pass, setPass] = useState<TestRideView | null>(null);
  const [loading, setLoading] = useState(Boolean(initialCode));
  const [error, setError] = useState('');

  const loadPass = useCallback(async (code: string) => {
    const trimmed = code.trim();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchTestRideByPassCode(trimmed);
      setPass(data);
    } catch (err) {
      setPass(null);
      setError(err instanceof Error ? err.message : 'Test ride pass not found.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialCode) return;
    let active = true;
    fetchTestRideByPassCode(initialCode.trim())
      .then((data) => {
        if (active) setPass(data);
      })
      .catch((err) => {
        if (!active) return;
        setPass(null);
        setError(err instanceof Error ? err.message : 'Test ride pass not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialCode]);

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    loadPass(lookupCode);
  }

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container className="max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              Digital Boarding Pass Lookup
            </span>
            <h1 className="font-headline-lg text-headline-lg-mobile md:text-display-hero text-pure-white uppercase mt-1">
              Test Ride Pass
            </h1>
          </div>
          <Link
            href="/test-ride/book"
            className="px-5 py-2.5 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase"
          >
            New Booking
          </Link>
        </div>

        <form onSubmit={handleLookup} className="p-4 rounded-2xl bg-surface-dark border border-surface-border flex flex-col sm:flex-row gap-3">
          <label htmlFor="pass-code-input" className="sr-only">
            Enter boarding pass code
          </label>
          <input
            id="pass-code-input"
            type="text"
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value)}
            placeholder="Enter Pass Code (e.g. HRN-4812-PUL)"
            className="flex-1 px-4 py-3 rounded-xl bg-surface-container-lowest border border-surface-border text-pure-white text-sm font-mono outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={loading || !lookupCode.trim()}
            className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Looking Up...' : 'Lookup Pass'}
          </button>
        </form>

        {error && (
          <div role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
            {error}
          </div>
        )}

        {pass ? (
          <div className="p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-surface-border">
              <div>
                <span className="font-mono text-xs text-primary">{pass.passCode}</span>
                <h2 className="font-headline-md text-pure-white uppercase mt-0.5">{pass.vehicleName}</h2>
                <p className="text-xs text-telemetry-muted">{pass.variantName}</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-primary font-badge-pill text-badge-pill uppercase">
                Status: {pass.status}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs text-telemetry-muted uppercase block">Rider</span>
                <span className="text-pure-white">{pass.fullName}</span>
              </div>
              <div>
                <span className="text-xs text-telemetry-muted uppercase block">Mode</span>
                <span className="text-pure-white uppercase">{pass.experienceMode}</span>
              </div>
              <div>
                <span className="text-xs text-telemetry-muted uppercase block">Location</span>
                <span className="text-pure-white">{pass.locationName} ({pass.city})</span>
              </div>
              <div>
                <span className="text-xs text-telemetry-muted uppercase block">Preferred Appointment</span>
                <span className="text-pure-white">{pass.slotDate} · {pass.slotTime}</span>
              </div>
            </div>
          </div>
        ) : !loading && !error ? (
          <div className="p-space-xl rounded-2xl bg-surface-dark border border-surface-border text-center space-y-3">
            <p className="text-pure-white font-headline-sm">Enter your boarding pass code above</p>
            <p className="text-sm text-telemetry-muted">
              Signed-in customers can also view all scheduled passes in{' '}
              <Link href="/account/bookings" className="text-primary underline">
                Account Bookings
              </Link>.
            </p>
          </div>
        ) : null}
      </Container>
    </div>
  );
}

export default function TestRidePassPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-deep-black" />}>
      <TestRidePassContent />
    </Suspense>
  );
}
