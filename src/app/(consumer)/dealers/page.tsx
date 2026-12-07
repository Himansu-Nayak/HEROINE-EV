'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { fetchDealers, type DealerView } from '@/lib/api/endpoints/business';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';

const STUDIO_COORDS: Record<string, { x: number; y: number }> = {
  indiranagar: { x: 38, y: 66 },
  koramangala: { x: 46, y: 74 },
  'bandra-west': { x: 26, y: 48 },
  'connaught-place': { x: 64, y: 28 },
};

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
      setError(err instanceof Error ? err.message : 'Unable to load authorized studios from server.');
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
        setError(err instanceof Error ? err.message : 'Unable to load authorized studios from server.');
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
              Dealer Directory // Live Studio Registry
            </span>
            <h1 className="font-headline-lg text-headline-lg-mobile md:text-display-hero text-pure-white uppercase mt-1">
              Experience Studios &amp; Hubs
            </h1>
            <p className="text-sm text-telemetry-muted mt-2 max-w-2xl">
              Explore authorized HEROINE-EV studios and test-ride hubs. Seeded studio entries are clearly marked as demo locations.
            </p>
          </div>
          <Link
            href="/contact/inquiry"
            className="px-5 py-2.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary transition-colors"
          >
            Submit Studio Inquiry
          </Link>
        </div>

        {/* Search & City Filter Bar */}
        <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border mb-space-lg flex flex-col lg:flex-row gap-4 justify-between">
          <div className="flex-1 flex items-center gap-2 bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2 focus-within:border-primary">
            <Icon name="search" className="text-telemetry-muted text-[20px]" />
            <label htmlFor="dealer-search" className="sr-only">
              Search studios by city, dealer name, or address
            </label>
            <input
              id="dealer-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Indiranagar, Koramangala, Bengaluru, Mumbai, Delhi..."
              className="w-full bg-transparent text-pure-white text-sm outline-none placeholder-telemetry-muted"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by city">
            {cities.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCityFilter(c)}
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
          <div className="p-space-xl rounded-2xl bg-surface-dark border border-surface-border text-center text-telemetry-muted">
            Loading authorized HEROINE-EV studios...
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
            <p className="text-pure-white font-headline-sm">No studios match your search</p>
            <p className="text-sm text-telemetry-muted">
              Try clearing your city filter or searching for Bengaluru, Mumbai, or Delhi.
            </p>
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
                          {dealer.flagship ? 'Flagship Studio' : 'Experience Studio'} · {dealer.city}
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
                        View Details
                      </Link>
                      <Link
                        href={`/test-ride/book?studio=${dealer.slug}&city=${encodeURIComponent(dealer.city)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="px-4 py-1.5 rounded-full bg-primary text-deep-black font-badge-pill text-[10px] uppercase"
                      >
                        Book Test Ride
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Interactive Studio Preview Canvas */}
            <div className="lg:col-span-7 relative min-h-[460px] rounded-2xl overflow-hidden border border-surface-border bg-surface-dark">
              <StitchImage
                src="/images/stitch/25-monolithic-hyper-minimalist-concrete-57485770.jpg"
                alt="HEROINE Studio Architectural Locator"
                className="w-full h-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-deep-black via-deep-black/30 to-deep-black/40" />

              {filtered.map((d, idx) => {
                const coords = STUDIO_COORDS[d.slug] || { x: 25 + idx * 18, y: 40 + (idx % 2) * 20 };
                const isSelected = activeDealer?.slug === d.slug;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedSlug(d.slug)}
                    style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full border text-xs font-badge-pill uppercase transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-primary text-deep-black border-pure-white scale-110 z-20 halo-green-lg'
                        : 'bg-surface-dark/95 text-pure-white border-surface-border hover:border-primary z-10'
                    }`}
                  >
                    <Icon name="electric_scooter" className="text-[14px]" />
                    <span>{d.city}</span>
                  </button>
                );
              })}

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
                      Book Test Ride
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </Container>
    </div>
  );
}
