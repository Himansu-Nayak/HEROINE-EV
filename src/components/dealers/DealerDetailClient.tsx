'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchDealerBySlug, type DealerView } from '@/lib/api/endpoints/business';
import { VEHICLES } from '@/data/vehicles';
import { Container } from '@/components/ui/Container';
import { StitchImage } from '@/components/ui/StitchImage';

export function DealerDetailClient({ slug }: { slug: string }) {
  const [dealer, setDealer] = useState<DealerView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDealer = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDealerBySlug(slug);
      setDealer(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load registry entry.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    let active = true;
    fetchDealerBySlug(slug)
      .then((data) => {
        if (active) setDealer(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load registry entry.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex flex-col w-full bg-deep-black py-space-2xl">
        <Container>
          <div className="p-space-xl rounded-2xl bg-surface-dark border border-surface-border text-telemetry-muted">
            <h1 className="font-headline-md text-pure-white uppercase mb-2">
              Odisha Network Registry Entry
            </h1>
            Loading registry entry...
          </div>
        </Container>
      </div>
    );
  }

  if (error || !dealer) {
    return (
      <div className="flex flex-col w-full bg-deep-black py-space-2xl">
        <Container className="max-w-3xl">
          <div role="alert" className="p-space-xl rounded-2xl bg-surface-dark border border-red-500/40 space-y-4">
            <h1 className="font-headline-md text-pure-white uppercase">Registry Entry Not Found</h1>
            <p className="text-sm text-red-300">{error || 'Requested registry entry could not be found.'}</p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={loadDealer}
                className="px-5 py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
              >
                Retry
              </button>
              <Link
                href="/dealers"
                className="px-5 py-2.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase"
              >
                Odisha Network Registry
              </Link>
            </div>
          </div>
        </Container>
      </div>
    );
  }

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(dealer.address)}`;

  return (
    <div className="flex flex-col w-full bg-deep-black">
      <section className="relative min-h-[60vh] flex items-end border-b border-surface-border overflow-hidden">
        <StitchImage
          src="/images/stitch/25-monolithic-hyper-minimalist-concrete-57485770.jpg"
          alt={dealer.name}
          priority
          className="absolute inset-0 w-full h-full object-cover brightness-[0.6]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/55 to-transparent" />
        <Container className="relative z-10 py-space-2xl">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-primary font-badge-pill text-badge-pill uppercase tracking-widest mb-3">
            {dealer.flagship ? 'Registry Entry' : 'Network Entry'} · {dealer.city} · Verification Pending
          </span>
          <h1 className="font-display-hero text-[2rem] md:text-display-hero text-pure-white uppercase leading-tight">
            {dealer.name}
          </h1>
          <p className="font-body-lg text-on-surface-variant mt-3 max-w-2xl">
            {dealer.address}
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link
              href={`/test-ride/book?studio=${dealer.slug}&city=${encodeURIComponent(dealer.city)}`}
              className="px-6 py-3 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-brand-pink"
            >
              Book Test Ride
            </Link>
            <Link
              href={`/contact/inquiry?city=${encodeURIComponent(dealer.city)}&topic=${encodeURIComponent(`Network Inquiry — ${dealer.name}`)}`}
              className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest"
            >
              Submit Inquiry
            </Link>
            <Link
              href="/dealers"
              className="px-6 py-3 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:border-primary"
            >
              Odisha Network Registry
            </Link>
          </div>
        </Container>
      </section>

      <section className="py-space-2xl bg-surface border-b border-surface-border">
        <Container>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter mb-space-2xl">
            <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border">
              <span className="font-badge-pill text-[10px] text-primary uppercase">Operating Hours</span>
              <p className="text-pure-white font-headline-sm mt-2">{dealer.operatingHours}</p>
            </div>
            <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border">
              <span className="font-badge-pill text-[10px] text-primary uppercase">Contact Phone</span>
              <p className="text-pure-white font-headline-sm mt-2">
                {dealer.phone || 'Contact via online inquiry'}
              </p>
            </div>
            <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border">
              <span className="font-badge-pill text-[10px] text-primary uppercase">Registry Address</span>
              <p className="text-sm text-telemetry-muted mt-2 mb-3">{dealer.address}</p>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-label-data uppercase text-primary hover:underline"
              >
                Verify Address in Maps →
              </a>
            </div>
          </div>

          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mb-space-lg">
            Explore Vehicles for Test Ride
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            {VEHICLES.map((v) => (
              <div key={v.id} className="rounded-2xl bg-surface-dark border border-surface-border overflow-hidden flex flex-col justify-between">
                <div className="h-44 bg-pure-white p-3 flex items-center justify-center">
                  <StitchImage src={v.image} alt={v.alt} className="max-h-36 w-auto object-contain" />
                </div>
                <div className="p-space-lg">
                  <h3 className="font-headline-md text-pure-white uppercase">{v.name}</h3>
                  <p className="text-xs text-telemetry-muted mt-2">{v.description}</p>
                  <div className="flex flex-wrap gap-2 mt-4">
                    <Link
                      href={`/test-ride/book?model=${v.id}&studio=${dealer.slug}&city=${encodeURIComponent(dealer.city)}`}
                      className="px-4 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-[10px] uppercase"
                    >
                      Book Ride
                    </Link>
                    <Link
                      href={`/reserve?model=${v.id}&city=${encodeURIComponent(dealer.city)}`}
                      className="px-4 py-2 rounded-full border border-surface-border text-pure-white font-badge-pill text-[10px] uppercase hover:border-primary"
                    >
                      Reserve
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}
