'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from './AuthContext';

const PUBLIC_AUTH_ROUTES = new Set([
  '/account/login',
  '/account/register',
  '/account/verify-email',
  '/account/forgot-password',
  '/account/reset-password',
]);

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();

  const isPublicAuth = PUBLIC_AUTH_ROUTES.has(pathname);

  useEffect(() => {
    if (loading) return;
    if (!user && !isPublicAuth) {
      router.replace(`/account/login?next=${encodeURIComponent(pathname)}`);
    } else if (user && (pathname === '/account/login' || pathname === '/account/register')) {
      router.replace('/account');
    }
  }, [user, loading, isPublicAuth, pathname, router]);

  if (isPublicAuth) {
    return <>{children}</>;
  }

  if (loading || !user) {
    return (
      <div className="px-margin-mobile md:px-margin py-space-2xl flex items-center justify-center">
        <div className="p-space-xl rounded-2xl bg-surface-dark border border-surface-border text-center space-y-2">
          <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
            Aura Security Enclave
          </span>
          <p className="text-sm text-telemetry-muted">Verifying authenticated session...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
