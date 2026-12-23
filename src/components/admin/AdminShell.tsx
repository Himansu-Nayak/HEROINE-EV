'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Icon } from '@/components/ui/Icon';
import { AuthProvider, useAuth } from '@/components/auth/AuthContext';

const ADMIN_LINKS = [
  { label: 'Owner ERP Overview', href: '/admin/erp', icon: 'account_balance' },
  { label: 'Accounting & Ledger', href: '/admin/erp/accounting', icon: 'receipt_long' },
  { label: 'Startup Inception Costs', href: '/admin/erp/inception', icon: 'rocket_launch' },
  { label: 'Warehouse Inventory', href: '/admin/erp/inventory', icon: 'warehouse' },
  { label: 'Serialized Vehicles', href: '/admin/erp/inventory/vehicles', icon: 'qr_code_2' },
  { label: 'Procurement & Invoices', href: '/admin/erp/procurement', icon: 'local_shipping' },
  { label: 'Distributor Portal', href: '/distributor', icon: 'hub' },
  { label: 'Dashboard', href: '/admin/dashboard', icon: 'dashboard' },
  { label: 'CRM Leads', href: '/admin/crm/leads', icon: 'contacts' },
  { label: 'Dealers', href: '/admin/dealers', icon: 'storefront' },
  { label: 'Vehicles', href: '/admin/vehicles', icon: 'two_wheeler' },
  { label: 'Inventory', href: '/admin/inventory', icon: 'inventory_2' },
  { label: 'Dealer Portal', href: '/dealer', icon: 'badge' },
  { label: 'Test Rides', href: '/admin/test-rides', icon: 'electric_scooter' },
  { label: 'Reservations', href: '/admin/reservations', icon: 'event_available' },
  { label: 'Service & Warranty', href: '/admin/service', icon: 'build' },
  { label: 'Notifications', href: '/admin/notifications', icon: 'notifications' },
  { label: 'Reports & Audit', href: '/admin/reports', icon: 'analytics' },
  { label: 'Users & Accounts', href: '/admin/users', icon: 'manage_accounts' },
  { label: 'Settings', href: '/admin/settings', icon: 'tune' },
];

const STAFF_ROLES = new Set([
  'OWNER',
  'SUPER_ADMIN',
  'ADMIN',
  'FINANCE_ACCOUNTANT',
  'INVENTORY_MANAGER',
  'DISTRIBUTOR',
  'STAFF',
  'OPERATIONS_MANAGER',
  'SALES_MANAGER',
  'DEALER_OWNER',
  'DEALER_ADMIN',
  'DEALER_MANAGER',
  'DEALER_SALES_EXECUTIVE',
  'SERVICE_MANAGER',
  'SERVICE_ADVISOR',
  'SUPPORT_AGENT',
  'AUDITOR',
]);

function AdminShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const hasStaffRole = Boolean(
    user?.roles?.some((r) => STAFF_ROLES.has(r))
  );

  async function handleSignOut() {
    setSidebarOpen(false);
    await logout();
    router.replace('/account/login');
  }

  return (
    <div className="min-h-screen bg-[#0E0E0E] text-pure-white">
      <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-[#111111]/95 backdrop-blur-md border-b border-surface-border px-4 lg:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle Admin Navigation"
            className="md:hidden p-2 rounded-lg border border-surface-border text-pure-white hover:border-primary cursor-pointer"
          >
            <Icon name={sidebarOpen ? 'close' : 'menu'} className="text-[20px]" />
          </button>
          <BrandLogo href="/" />
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#16A66A]/15 border border-[#16A66A]/40 text-[#16A66A] font-badge-pill text-[10px] uppercase tracking-widest">
            CRM &amp; Operations
          </span>
          {user?.demo && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-300 font-badge-pill text-[10px] uppercase tracking-widest">
              DEMO SANDBOX ACTIVE — SYNTHETIC DATA
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <span className="hidden sm:inline text-xs font-mono text-telemetry-muted">
              {user.email}
            </span>
          )}
          <Link
            href="/account"
            className="px-3 py-1.5 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-pure-white hover:border-primary"
          >
            Account
          </Link>
          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="px-3 py-1.5 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-telemetry-muted hover:text-pure-white cursor-pointer"
            >
              Sign Out
            </button>
          )}
        </div>
      </header>

      <aside className="fixed top-16 left-0 bottom-0 w-60 bg-[#111111] border-r border-surface-border hidden md:flex flex-col justify-between py-5 px-3 z-40">
        <nav aria-label="Admin Navigation" className="space-y-1">
          {ADMIN_LINKS.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== '/admin/dashboard' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#16A66A]/15 text-[#16A66A] border border-[#16A66A]/30'
                    : 'text-telemetry-muted hover:text-pure-white hover:bg-surface-container-lowest'
                }`}
              >
                <Icon name={item.icon} className="text-[18px]" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="px-3 pt-4 border-t border-surface-border text-[11px] text-telemetry-muted">
          <p className="font-mono uppercase">Production Freeze</p>
          <p className="mt-0.5">Local Operations Only</p>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 top-16 z-40 bg-black/75 md:hidden" onClick={() => setSidebarOpen(false)}>
          <nav
            aria-label="Mobile Admin Navigation"
            className="w-64 h-full bg-[#111111] border-r border-surface-border p-4 space-y-1"
            onClick={(e) => e.stopPropagation()}
          >
            {ADMIN_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs text-pure-white hover:bg-surface-container-lowest"
              >
                <Icon name={item.icon} className="text-[18px]" />
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
        </div>
      )}

      <main className="pt-16 md:pl-60 min-h-screen">
        {loading ? (
          <div className="p-8">
            <h1 className="font-headline-md text-pure-white uppercase">Operations Console</h1>
            <p className="mt-2 text-sm text-telemetry-muted">Verifying staff session...</p>
          </div>
        ) : !user ? (
          <div className="p-8 max-w-xl mx-auto">
            <div className="p-6 rounded-2xl bg-[#111111] border border-surface-border space-y-4">
              <h1 className="font-headline-md text-pure-white uppercase">Staff Sign-In Required</h1>
              <p className="text-sm text-telemetry-muted">
                Please sign in with an authorized ADMIN or DEALER_ADMIN account to access HEROINE-EV Operations.
              </p>
              <Link
                href="/account/login"
                className="inline-block px-5 py-2.5 rounded-full bg-[#16A66A] text-deep-black font-badge-pill text-xs uppercase"
              >
                Sign In
              </Link>
            </div>
          </div>
        ) : !hasStaffRole ? (
          <div role="alert" className="p-8 max-w-xl mx-auto">
            <div className="p-6 rounded-2xl bg-[#111111] border border-red-500/40 space-y-3">
              <h1 className="font-headline-md text-pure-white uppercase">403 — Insufficient Permissions</h1>
              <p className="text-sm text-red-300">
                Your account does not have ADMIN or DEALER_ADMIN privileges. Customer accounts cannot access internal CRM operations.
              </p>
              <Link
                href="/account"
                className="inline-block px-5 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-pure-white"
              >
                Return to Customer Portal
              </Link>
            </div>
          </div>
        ) : (
          <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto">{children}</div>
        )}
      </main>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AdminShellInner>{children}</AdminShellInner>
    </AuthProvider>
  );
}
