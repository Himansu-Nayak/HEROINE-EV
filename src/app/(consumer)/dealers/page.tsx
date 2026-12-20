'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { fetchDealers, type DealerView } from '@/lib/api/endpoints/business';
import { ODISHA_NETWORK_DISCLOSURE } from '@/data/odisha-network';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';

export default function DealersLocatorPage() {
  const [dealers, setDealers] = useState<DealerView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cityFilter, setCityFilter] = useState('All Cities');
  const [query, setQuery] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string>('');

  const loadDealers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchDealers();
      setDealers(list);
      if (list.length > 0) {
        setSelectedSlug((prev) => prev || list[0].slug);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load network registry entries from server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchDealers()
      .then((list) => {
        if (!active) return;
        setDealers(list);
        if (list.length > 0) {
          setSelectedSlug((prev) => prev || list[0].slug);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load network registry entries from server.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(dealers.map((d) => d.city)));
    return ['All Cities', ...unique];
  }, [dealers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dealers.filter((d) => {
      if (cityFilter !== 'All Cities' && d.city !== cityFilter) return false;
      if (
        q &&
        !d.name.toLowerCase().includes(q) &&
        !d.city.toLowerCase().includes(q) &&
        !d.address.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dealers, cityFilter, query]);

  const activeDealer = filtered.find((d) => d.slug === selectedSlug) || filtered[0] || null;

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-xl">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-space-lg">
          <div>
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              ODISHA NETWORK REGISTRY // LIVE API-DRIVEN DIRECTORY
            </span>
            <h1 className="font-headline-lg text-headline-lg-mobile md:text-display-hero text-pure-white uppercase mt-1">
              Odisha Network Registry
            </h1>
            <p className="text-sm text-telemetry-muted mt-2 max-w-2xl">
              Search registry entries by Odisha city or PIN code. Entries are sourced from the live
              server registry; physical addresses, phone numbers, and operational status are shown
              only as returned by the registry and must not be treated as verified unless confirmed
              by HEROINE-EV.
            </p>
          </div>
          <Link
            href="/contact/inquiry"
            className="px-5 py-2.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary transition-colors"
          >
            Submit Network Inquiry
          </Link>
        </div>

        {/* Search & City Filter Bar */}
        <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border mb-space-lg flex flex-col lg:flex-row gap-4 justify-between">
          <div className="flex-1 flex items-center gap-2 bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2 focus-within:border-primary">
            <Icon name="search" className="text-telemetry-muted text-[20px]" />
            <label htmlFor="dealer-search" className="sr-only">
              Search registry entries by city, name, or address
            </label>
            <input
              id="dealer-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Bhubaneswar, Cuttack, Rourkela, Sambalpur, Puri, Berhampur..."
              className="w-full bg-transparent text-pure-white text-sm outline-none placeholder-telemetry-muted"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by city">
            {cities.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCityFilter(c)}
                aria-pressed={cityFilter === c}
                className={`px-3.5 py-2 rounded-full font-badge-pill text-badge-pill uppercase cursor-pointer ${
                  cityFilter === c
                    ? 'bg-primary text-deep-black'
                    : 'bg-surface-container-lowest border border-surface-border text-telemetry-muted hover:text-pure-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div
            role="status"
            className="p-space-xl rounded-2xl bg-surface-dark border border-surface-border text-center text-telemetry-muted"
          >
            Loading Odisha network registry entries...
          </div>
        ) : error ? (
          <div role="alert" className="p-space-xl rounded-2xl bg-surface-dark border border-red-500/40 text-center space-y-4">
            <p className="text-red-300 text-sm">{error}</p>
            <button
              type="button"
              onClick={loadDealers}
              className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-space-xl rounded-2xl bg-surface-dark border border-surface-border text-center space-y-3">
            <p className="text-pure-white font-headline-sm">
              {dealers.length === 0
                ? 'No verified Odisha network locations are published yet'
                : 'No registry entries match your search'}
            </p>
            <p className="text-sm text-telemetry-muted max-w-xl mx-auto">
              {dealers.length === 0
                ? 'Physical HEROINE-EV studios and partner locations are listed only after documentary verification. You can still book a test-ride request or submit an inquiry online.'
                : 'Try clearing your city filter or searching for an Odisha city or PIN code.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {dealers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCityFilter('All Cities');
                  }}
                  className="px-5 py-2 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
              <Link
                href="/test-ride/book"
                className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
              >
                Book Priority Test Ride
              </Link>
              <Link
                href="/contact/inquiry"
                className="px-5 py-2 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary"
              >
                Submit Inquiry
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-stretch">
            <div className="lg:col-span-5 flex flex-col gap-3 max-h-[640px] overflow-y-auto pr-1">
              {filtered.map((dealer) => {
                const selected = activeDealer?.slug === dealer.slug;
                return (
                  <div
                    key={dealer.id}
                    onClick={() => setSelectedSlug(dealer.slug)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedSlug(dealer.slug);
                      }
                    }}
                    className={`p-space-md rounded-2xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-surface-dark border-primary halo-green'
                        : 'bg-surface-dark border-surface-border hover:border-outline'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-badge-pill text-[10px] text-primary uppercase">
                          Registry Entry · {dealer.city} · Verification Subject to Confirmation
                        </span>
                        <h2 className="font-headline-sm text-pure-white mt-0.5">{dealer.name}</h2>
                      </div>
                    </div>
                    <p className="text-xs text-telemetry-muted mt-2">{dealer.address}</p>
                    <div className="flex flex-wrap gap-3 mt-3 text-[11px] font-label-data text-on-surface-variant">
                      <span>{dealer.operatingHours}</span>
                      {dealer.phone && <span>{dealer.phone}</span>}
                    </div>
                    <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-surface-border">
                      <Link
                        href={`/dealers/${dealer.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="px-4 py-1.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-[10px] uppercase hover:border-primary"
                      >
                        View Entry
                      </Link>
                      <Link
                        href={`/test-ride/book?studio=${dealer.slug}&city=${encodeURIComponent(dealer.city)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="px-4 py-1.5 rounded-full bg-primary text-deep-black font-badge-pill text-[10px] uppercase"
                      >
                        Request Test Ride
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Registry Detail Panel — no fabricated map pins or coordinates */}
            <div className="lg:col-span-7 relative min-h-[460px] rounded-2xl overflow-hidden border border-surface-border bg-surface-dark">
              <StitchImage
                src="/images/stitch/25-monolithic-hyper-minimalist-concrete-57485770.jpg"
                alt="Odisha network registry architectural backdrop — no coordinate pins shown"
                className="w-full h-full object-cover opacity-40"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/55 to-deep-black/35" />

              <div className="absolute top-4 left-4 right-4 p-4 rounded-xl bg-surface-dark/95 backdrop-blur-md border border-surface-border">
                <span className="font-badge-pill text-[10px] text-secondary uppercase block">
                  No map pins displayed
                </span>
                <p className="text-xs text-telemetry-muted mt-1">
                  Verified station and studio coordinates are not yet available in the platform.
                  Registry entries are listed without location pins to avoid implying unverified
                  physical locations.
                </p>
              </div>

              {activeDealer && (
                <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-surface-dark/95 backdrop-blur-md border border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="font-badge-pill text-[10px] text-primary uppercase">
                      {activeDealer.operatingHours}
                    </span>
                    <h3 className="font-headline-sm text-pure-white">{activeDealer.name}</h3>
                    <p className="text-xs text-telemetry-muted">{activeDealer.address}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Link
                      href={`/dealers/${activeDealer.slug}`}
                      className="px-4 py-2 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary"
                    >
                      Details
                    </Link>
                    <Link
                      href={`/test-ride/book?studio=${activeDealer.slug}&city=${encodeURIComponent(activeDealer.city)}`}
                      className="px-4 py-2 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase"
                    >
                      Request Test Ride
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        <p className="mt-space-lg text-[11px] font-label-data text-telemetry-muted leading-relaxed">
          {ODISHA_NETWORK_DISCLOSURE}
        </p>
      </Container>
    </div>
  );
}
