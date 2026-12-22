'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Icon } from '@/components/ui/Icon';
import { MotionSignal } from '@/components/motion/MotionSignal';
import { MotionPauseControl } from '@/components/motion/MotionPauseControl';
import { AuthProvider, useAuth } from '@/components/auth/AuthContext';
import { AuthGuard } from '@/components/auth/AuthGuard';

const SIDEBAR_LINKS = [
  { label: 'Overview', href: '/account', icon: 'dashboard' },
  { label: 'Digital Garage', href: '/account/garage', icon: 'garage' },
  { label: 'Orders & Rides', href: '/account/bookings', icon: 'event_available' },
  { label: 'Service & Logs', href: '/account/service', icon: 'build' },
  { label: 'Documents', href: '/account/documents', icon: 'folder_open' },
  { label: 'Settings', href: '/account/settings', icon: 'tune' },
];

function DashboardShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleSignOut() {
    setSidebarOpen(false);
    await logout();
    router.replace('/account/login');
  }

  return (
    <div className="min-h-screen bg-deep-black">
      {/* Top Owner Telemetry Header */}
      <header className="fixed top-0 left-0 right-0 w-full z-50 bg-[#111111]/85 backdrop-blur-xl border-b border-surface-border">
        <div className="h-20 w-full px-margin-mobile lg:px-margin mx-auto flex items-center justify-between gap-gutter">
          <div className="flex items-center gap-space-md lg:gap-space-lg">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle Owner Sidebar"
              className="md:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2 rounded-full border border-surface-border text-pure-white hover:border-primary cursor-pointer"
            >
              <Icon name={sidebarOpen ? 'close' : 'menu'} className="text-[20px]" />
            </button>
            <BrandLogo href="/" />
            <div className="hidden md:flex items-center gap-space-xs px-space-sm py-1 rounded-full border border-primary/30 bg-primary/10 text-primary">
              <MotionSignal accent="primary" size="xs" />
              <span className="font-badge-pill text-badge-pill uppercase tracking-widest">
                Digital Garage Hub
              </span>
            </div>
            <MotionPauseControl className="hidden lg:inline-flex" />
          </div>

          <div className="flex items-center gap-space-sm sm:gap-space-md">
            <div className="hidden xl:flex items-center gap-space-md mr-space-sm">
              <span className="font-label-data text-label-data text-telemetry-muted">
                CHASSIS ID: <span className="text-pure-white font-mono">HRN-9982-PX</span>
              </span>
              <div className="flex items-center gap-space-xs px-space-sm py-1 rounded-full bg-surface-dark border border-surface-border">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <span className="font-badge-pill text-badge-pill uppercase text-pure-white">
                  Connected 98%
                </span>
              </div>
            </div>

            <Link
              href="/test-ride/book"
              className="hidden sm:inline-flex items-center justify-center px-space-md py-2 rounded-full border border-brand-pink text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-secondary-container transition-all"
            >
              Book Ride
            </Link>
            <Link
              href="/reserve"
              className="inline-flex items-center justify-center px-space-lg py-2 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-brand-pink transition-all halo-pink"
            >
              Reserve
            </Link>
            <Link
              href="/account"
              title="Customer Portal"
              aria-label="Customer Portal"
              className="relative w-9 h-9 rounded-full bg-primary/20 border border-primary flex items-center justify-center text-primary transition-all shadow-[0_0_12px_rgba(96,221,156,0.3)]"
            >
              <Icon name="person" className="text-[18px]" />
            </Link>
          </div>
        </div>
      </header>

      {/* Fixed Desktop Sidebar */}
      <aside className="fixed top-20 left-0 bottom-0 w-64 bg-surface-dark border-r border-surface-border hidden md:flex flex-col justify-between py-space-lg z-40">
        <div className="flex flex-col gap-space-md px-space-md">
          <div className="px-space-sm pb-space-sm border-b border-surface-border">
            <span className="font-badge-pill text-badge-pill uppercase text-telemetry-muted tracking-widest">
              Owner Telemetry
            </span>
            <p className="font-headline-sm text-headline-sm text-pure-white mt-1">Owner Portal</p>
          </div>

          <nav aria-label="Owner Portal Navigation" className="flex flex-col gap-1">
            {SIDEBAR_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-space-sm px-space-md py-space-sm rounded-lg font-label-data text-label-data uppercase tracking-wider transition-all ${
                    active
                      ? 'bg-surface-container-high text-primary font-bold border-l-2 border-primary'
                      : 'text-on-surface-variant hover:text-pure-white hover:bg-surface-container'
                  }`}
                >
                  <Icon name={item.icon} className="text-[18px]" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="px-space-md pt-space-md border-t border-surface-border flex flex-col gap-space-sm">
          <div className="flex items-center justify-between text-telemetry-muted font-badge-pill text-badge-pill uppercase px-space-sm">
            <span>Security Sync</span>
            <span className="text-primary">Encrypted</span>
          </div>
          <Link
            href="/"
            className="font-label-data text-label-data uppercase text-on-surface-variant hover:text-primary transition-colors px-space-sm py-1 flex items-center justify-between"
          >
            <span>Public Showcase</span>
            <Icon name="open_in_new" className="text-[14px]" />
          </Link>
          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="font-label-data text-label-data uppercase text-telemetry-muted hover:text-error transition-colors px-space-sm py-1 flex items-center justify-between cursor-pointer"
            >
              <span>Sign Out</span>
              <Icon name="logout" className="text-[14px]" />
            </button>
          ) : (
            <Link
              href="/account/login"
              className="font-label-data text-label-data uppercase text-telemetry-muted hover:text-primary transition-colors px-space-sm py-1 flex items-center justify-between"
            >
              <span>Sign In</span>
              <Icon name="login" className="text-[14px]" />
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 top-20 z-40 bg-deep-black/80 backdrop-blur-md md:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="w-64 h-full bg-surface-dark border-r border-surface-border flex flex-col justify-between py-space-lg px-space-md"
            onClick={(e) => e.stopPropagation()}
          >
            <nav className="flex flex-col gap-1">
              {SIDEBAR_LINKS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-space-sm px-space-md py-3 rounded-lg font-label-data text-label-data uppercase tracking-wider ${
                      active
                        ? 'bg-surface-container-high text-primary font-bold border-l-2 border-primary'
                        : 'text-on-surface-variant hover:text-pure-white hover:bg-surface-container'
                    }`}
                  >
                    <Icon name={item.icon} className="text-[18px]" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="pt-space-md border-t border-surface-border flex flex-col gap-2">
              {user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="font-label-data text-label-data uppercase text-telemetry-muted hover:text-error px-space-sm py-2 flex items-center justify-between cursor-pointer"
                >
                  <span>Sign Out</span>
                  <Icon name="logout" className="text-[14px]" />
                </button>
              ) : (
                <Link
                  href="/account/login"
                  onClick={() => setSidebarOpen(false)}
                  className="font-label-data text-label-data uppercase text-telemetry-muted hover:text-primary px-space-sm py-2 flex items-center justify-between"
                >
                  <span>Sign In</span>
                  <Icon name="login" className="text-[14px]" />
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}

      <main className="w-full pt-20 md:pl-64 bg-deep-black min-h-screen">
        <AuthGuard>{children}</AuthGuard>
      </main>
    </div>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <DashboardShellInner>{children}</DashboardShellInner>
    </AuthProvider>
  );
}
