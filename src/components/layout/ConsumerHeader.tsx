'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import { MotionSignal } from '@/components/motion/MotionSignal';
import { HEADER_NAV_ITEMS, MEGA_MENUS, SEARCH_INDEX } from '@/data/navigation';
import { ODISHA_PRIMARY_CITIES } from '@/data/odisha';

const CITIES = ODISHA_PRIMARY_CITIES;
const CITY_STORAGE_KEY = 'heroine-ev-selected-city-v1';

function cityQueryValue(cityLabel: string): string {
  return cityLabel.split('·')[0].trim();
}

function subscribeToStoredCity(callback: () => void) {
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}

function getStoredCitySnapshot(): string | null {
  try {
    return window.localStorage.getItem(CITY_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getStoredCityServerSnapshot(): string | null {
  return null;
}

export function ConsumerHeader() {
  const pathname = usePathname();
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [openMenuState, setOpenMenuState] = useState<{ id: string; path: string } | null>(null);
  const [mobilePath, setMobilePath] = useState<string | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>('vehicles');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cityOpen, setCityOpen] = useState(false);
  const [cityOverride, setCityOverride] = useState<string | null>(null);
  const storedCity = useSyncExternalStore(
    subscribeToStoredCity,
    getStoredCitySnapshot,
    getStoredCityServerSnapshot
  );
  const selectedCity =
    cityOverride ??
    (storedCity && CITIES.includes(storedCity) ? storedCity : CITIES[0]);

  const openMenu = openMenuState && openMenuState.path === pathname ? openMenuState.id : null;
  const mobileOpen = mobilePath === pathname;
  const setOpenMenu = (id: string | null) =>
    setOpenMenuState(id ? { id, path: pathname } : null);
  const setMobileOpen = (open: boolean | ((prev: boolean) => boolean)) => {
    const next = typeof open === 'function' ? open(mobileOpen) : open;
    setMobilePath(next ? pathname : null);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuState(null);
        setSearchOpen(false);
        setCityOpen(false);
        setMobilePath(null);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const overlayOpen = mobileOpen || searchOpen;
  useEffect(() => {
    if (!overlayOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [overlayOpen]);

  const selectCity = (city: string) => {
    setCityOverride(city);
    setCityOpen(false);
    try {
      window.localStorage.setItem(CITY_STORAGE_KEY, city);
    } catch {
      // Ignore localStorage access errors.
    }
  };

  const selectedCityParam = cityQueryValue(selectedCity);
  const testRideHref = `/test-ride/book?city=${encodeURIComponent(selectedCityParam)}`;
  const reserveHref = `/reserve?city=${encodeURIComponent(selectedCityParam)}`;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SEARCH_INDEX.slice(0, 7);
    return SEARCH_INDEX.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [searchQuery]);

  const isNavActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {showAnnouncement && (
        <aside
          id="announcement-bar"
          aria-label="Announcement"
          className="w-full bg-[#0d0d0d] border-b border-surface-border text-xs tracking-wider font-label-data text-pure-white py-2 px-4 z-50 relative"
        >
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2">
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <MotionSignal accent="primary" size="sm" />
              <span className="text-brand-green font-bold uppercase tracking-widest text-[11px]">
                Odisha Network
              </span>
            </div>
            <div className="flex-1 text-center font-medium tracking-widest text-[10px] sm:text-[11px] uppercase text-on-surface">
              ODISHA. POWERED BY ELECTRIC. • 400+ EV STATIONS REPORTED STATEWIDE (PIB, 16 DEC
              2025) •{' '}
              <Link
                href={testRideHref}
                className="text-brand-pink hover:underline font-bold"
              >
                BOOK TEST RIDE IN ODISHA
              </Link>
            </div>
            <button
              type="button"
              aria-label="Close Announcement"
              onClick={() => setShowAnnouncement(false)}
              className="text-telemetry-muted hover:text-pure-white transition-colors p-1 rounded shrink-0 cursor-pointer"
            >
              <Icon name="close" className="text-[16px]" />
            </button>
          </div>
        </aside>
      )}

      <header
        className="sticky top-0 left-0 right-0 w-full z-40 bg-[#111111]/90 backdrop-blur-xl border-b border-surface-border overflow-x-clip"
        onMouseLeave={() => setOpenMenu(null)}
      >
        <div className="h-20 w-full px-3 sm:px-margin-mobile lg:px-6 2xl:px-margin mx-auto max-w-[1440px] flex items-center justify-between gap-2 xl:gap-4">
          <div className="flex items-center shrink-0">
            <BrandLogo href="/" />
          </div>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden xl:flex items-center gap-2.5 2xl:gap-4 h-full shrink-0"
          >
            {HEADER_NAV_ITEMS.map((item) => {
              const active = isNavActive(item.href);
              if (!item.hasMegaMenu) {
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`font-label-data text-[11px] 2xl:text-label-data uppercase transition-colors py-space-sm whitespace-nowrap ${
                      active
                        ? 'text-primary font-bold'
                        : 'text-on-surface-variant hover:text-pure-white'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              }

              const isOpen = openMenu === item.id;
              return (
                <div
                  key={item.id}
                  className="h-full flex items-center relative"
                  onMouseEnter={() => setOpenMenu(item.id)}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenMenu(isOpen ? null : item.id)}
                    className={`font-label-data text-[11px] 2xl:text-label-data uppercase flex items-center gap-0.5 py-4 transition-colors cursor-pointer whitespace-nowrap ${
                      active || isOpen
                        ? 'text-primary font-bold'
                        : 'text-on-surface-variant hover:text-pure-white'
                    }`}
                  >
                    <span>{item.label}</span>
                    <Icon
                      name="expand_more"
                      className={`text-[16px] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-primary' : ''
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </nav>

          {/* Right Utility & Conversion Cluster */}
          <div className="flex items-center gap-space-xs sm:gap-space-sm shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search HEROINE-EV"
              title="Search (Ctrl+K)"
              className="p-2 text-on-surface-variant hover:text-pure-white transition-colors rounded-full hover:bg-surface-container-high cursor-pointer"
            >
              <Icon name="search" className="text-[20px]" />
            </button>

            <div className="relative hidden md:block xl:hidden 2xl:block">
              <button
                type="button"
                onClick={() => setCityOpen((v) => !v)}
                aria-expanded={cityOpen}
                aria-haspopup="menu"
                aria-label={`Select delivery city (currently ${selectedCityParam})`}
                className="flex items-center gap-space-xs px-space-sm py-1.5 rounded-full border border-surface-border text-on-surface-variant hover:border-outline hover:text-pure-white transition-all bg-surface-dark/60 cursor-pointer"
              >
                <Icon name="near_me" className="text-[15px] text-primary" />
                <span className="font-badge-pill text-badge-pill uppercase tracking-widest whitespace-nowrap">
                  {selectedCity}
                </span>
              </button>
              {cityOpen && (
                <div
                  role="menu"
                  aria-label="Choose delivery city"
                  className="absolute right-0 mt-2 w-48 rounded-2xl bg-surface-dark border border-surface-border shadow-2xl p-1.5 z-50"
                >
                  {CITIES.map((city) => (
                    <button
                      key={city}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selectedCity === city}
                      onClick={() => selectCity(city)}
                      className={`w-full text-left px-3 py-2 rounded-xl font-label-data text-label-data uppercase transition-colors cursor-pointer ${
                        selectedCity === city
                          ? 'bg-primary/15 text-primary'
                          : 'text-on-surface-variant hover:bg-surface-container hover:text-pure-white'
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Link
              href={testRideHref}
              className="hidden sm:inline-flex items-center justify-center px-3.5 2xl:px-space-md py-2 rounded-full border border-brand-pink text-pure-white font-badge-pill text-badge-pill uppercase tracking-wider 2xl:tracking-widest hover:bg-brand-pink transition-all whitespace-nowrap"
            >
              Book Test Ride
            </Link>

            <Link
              href={reserveHref}
              className="hidden sm:inline-flex items-center justify-center px-4 2xl:px-space-lg py-2 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-wider 2xl:tracking-widest hover:bg-brand-pink transition-all halo-pink whitespace-nowrap"
            >
              Reserve
            </Link>

            <Link
              href="/account"
              aria-label="Owner Portal"
              title="Owner Portal"
              className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-on-primary hover:bg-primary-fixed transition-colors shrink-0"
            >
              <Icon name="person" className="text-[18px]" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              className="xl:hidden p-2 rounded-full border border-surface-border text-pure-white hover:border-primary transition-colors cursor-pointer"
            >
              <Icon name={mobileOpen ? 'close' : 'menu'} className="text-[20px]" />
            </button>
          </div>
        </div>

        {/* Desktop Mega-Menu Overlay */}
        {openMenu && (
          <div className="kml-panel-enter hidden xl:block absolute left-0 top-full w-full bg-[#111111]/98 backdrop-blur-2xl border-b border-surface-border shadow-2xl py-8 px-margin z-40">
            <div className="max-w-[1440px] mx-auto">
              {openMenu === 'vehicles' ? (
                <>
                  <div className="flex justify-between items-center pb-4 mb-6 border-b border-surface-border">
                    <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                      {MEGA_MENUS.vehicles.eyebrow}
                    </span>
                    <div className="flex items-center gap-6">
                      {MEGA_MENUS.vehicles.quickLinks.map((ql) => (
                        <Link
                          key={ql.href}
                          href={ql.href}
                          className={`text-xs uppercase font-label-data flex items-center gap-1 transition-colors ${
                            ql.highlight
                              ? 'text-brand-pink hover:underline font-bold'
                              : 'text-on-surface hover:text-primary'
                          }`}
                        >
                          <span>{ql.label}</span>
                          {ql.highlight && <Icon name="arrow_forward" className="text-[14px]" />}
                        </Link>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-6">
                    {MEGA_MENUS.vehicles.cards.map((card) => (
                      <Link
                        key={card.title}
                        href={card.href}
                        className="group bg-surface-dark p-4 rounded-xl border border-surface-border hover:border-brand-pink transition-all"
                      >
                        <div className="h-36 rounded-lg overflow-hidden mb-3 bg-surface-container-lowest">
                          <StitchImage
                            src={card.image}
                            alt={`HEROINE ${card.title}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-headline-sm text-pure-white text-base">
                            {card.title}
                          </span>
                          <span className={`text-xs font-bold font-label-data ${card.statAccent}`}>
                            {card.stat}
                          </span>
                        </div>
                        <p className="text-xs text-telemetry-muted">{card.description}</p>
                      </Link>
                    ))}
                  </div>
                </>
              ) : (
                (() => {
                  const section = MEGA_MENUS[openMenu as Exclude<keyof typeof MEGA_MENUS, 'vehicles'>];
                  if (!section) return null;
                  return (
                    <div>
                      <div className="flex justify-between items-center pb-4 mb-6 border-b border-surface-border">
                        <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                          {section.eyebrow}
                        </span>
                        <button
                          type="button"
                          onClick={() => setOpenMenu(null)}
                          className="text-xs font-label-data uppercase text-telemetry-muted hover:text-pure-white cursor-pointer"
                        >
                          ESC to close
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-4">
                        {section.links.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            className="group p-4 rounded-2xl bg-surface-dark border border-surface-border hover:border-primary transition-all flex flex-col justify-between gap-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-headline-sm text-base text-pure-white group-hover:text-primary transition-colors">
                                {link.label}
                              </span>
                              <Icon
                                name="arrow_outward"
                                className="text-[16px] text-telemetry-muted group-hover:text-primary"
                              />
                            </div>
                            <p className="text-xs text-telemetry-muted leading-relaxed">
                              {link.description}
                            </p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className="kml-drawer-enter fixed inset-0 top-20 z-50 bg-deep-black/98 backdrop-blur-2xl overflow-y-auto px-margin-mobile py-space-lg xl:hidden border-t border-surface-border"
        >
          <div className="flex flex-col gap-space-md max-w-xl mx-auto pb-16">
            <div className="grid grid-cols-2 gap-space-sm">
              <Link
                href={testRideHref}
                onClick={() => setMobilePath(null)}
                className="py-3 px-4 rounded-full border border-brand-pink text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest text-center"
              >
                Book Test Ride
              </Link>
              <Link
                href={reserveHref}
                onClick={() => setMobilePath(null)}
                className="py-3 px-4 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest text-center"
              >
                Reserve
              </Link>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <div className="rounded-2xl bg-surface-dark border border-surface-border p-4">
                <span className="font-label-data text-[11px] uppercase tracking-wider text-telemetry-muted">
                  Delivery City
                </span>
                <div
                  className="mt-2 flex flex-wrap gap-2"
                  role="group"
                  aria-label="Choose delivery city"
                >
                  {CITIES.map((city) => (
                    <button
                      key={city}
                      type="button"
                      aria-pressed={selectedCity === city}
                      onClick={() => selectCity(city)}
                      className={`px-3 py-1.5 rounded-full border font-badge-pill text-[11px] uppercase cursor-pointer transition-colors ${
                        selectedCity === city
                          ? 'bg-primary text-deep-black border-primary'
                          : 'bg-surface-container-lowest border-surface-border text-telemetry-muted hover:text-pure-white'
                      }`}
                    >
                      {cityQueryValue(city)}
                    </button>
                  ))}
                </div>
              </div>

              {HEADER_NAV_ITEMS.map((item) => {
                if (!item.hasMegaMenu) {
                  const active = isNavActive(item.href);
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setMobilePath(null)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center justify-between p-4 rounded-2xl bg-surface-dark border font-headline-sm text-base text-pure-white ${
                        active ? 'border-primary text-primary' : 'border-surface-border'
                      }`}
                    >
                      <span>{item.label}</span>
                      <Icon name="arrow_forward" className="text-[18px] text-primary" />
                    </Link>
                  );
                }

                const expanded = mobileExpanded === item.id;
                const subLinks =
                  item.id === 'vehicles'
                    ? [
                        { label: 'Pulse S Flagship', href: '/vehicles/pulse-s' },
                        { label: 'All Vehicles Catalogue', href: '/vehicles' },
                        { label: 'Compare Models', href: '/vehicles/compare' },
                        { label: 'Pricing & EMI', href: '/pricing' },
                        { label: 'Accessories Ecosystem', href: '/accessories' },
                      ]
                    : MEGA_MENUS[item.id as Exclude<keyof typeof MEGA_MENUS, 'vehicles'>].links;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-surface-dark border border-surface-border overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setMobileExpanded(expanded ? null : item.id)}
                      className="w-full p-4 flex items-center justify-between text-left font-headline-sm text-base text-pure-white cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <Icon
                        name="expand_more"
                        className={`text-[20px] transition-transform ${
                          expanded ? 'rotate-180 text-primary' : ''
                        }`}
                      />
                    </button>
                    {expanded && (
                      <div className="px-4 pb-4 flex flex-col gap-2 border-t border-surface-border/60 pt-3">
                        {subLinks.map((sub) => (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            onClick={() => setMobilePath(null)}
                            className="py-2 px-3 rounded-xl text-sm text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors"
                          >
                            {sub.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              <Link
                href="/account"
                onClick={() => setMobilePath(null)}
                className="flex items-center justify-between p-4 rounded-2xl bg-primary/10 border border-primary/40 font-headline-sm text-base text-primary mt-2"
              >
                <span className="flex items-center gap-2">
                  <Icon name="person" className="text-[20px]" />
                  Owner Portal
                </span>
                <Icon name="arrow_forward" className="text-[18px]" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Command Search Modal */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search HEROINE-EV"
          className="fixed inset-0 z-50 bg-deep-black/85 backdrop-blur-xl flex items-start justify-center pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="kml-panel-enter w-full max-w-2xl rounded-2xl bg-surface-dark border border-surface-border shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-surface-border">
              <Icon name="search" className="text-[22px] text-primary" />
              <input
                type="search"
                autoFocus
                aria-label="Search HEROINE-EV"
                autoComplete="off"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Odisha network, models, test rides, warranty..."
                className="w-full bg-transparent text-pure-white placeholder-telemetry-muted font-body-md outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 rounded-full text-telemetry-muted hover:text-pure-white cursor-pointer"
              >
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-3 flex flex-col gap-1">
              {searchResults.length === 0 ? (
                <p className="p-6 text-center text-telemetry-muted text-sm">
                  No matching pages found for &ldquo;{searchQuery}&rdquo;.
                </p>
              ) : (
                searchResults.map((res) => (
                  <Link
                    key={res.href}
                    href={res.href}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-container transition-colors group"
                  >
                    <div>
                      <span className="font-badge-pill text-[10px] uppercase text-primary tracking-widest block">
                        {res.category}
                      </span>
                      <span className="font-headline-sm text-sm text-pure-white group-hover:text-primary transition-colors">
                        {res.title}
                      </span>
                    </div>
                    <Icon name="arrow_forward" className="text-[16px] text-telemetry-muted group-hover:text-primary" />
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
