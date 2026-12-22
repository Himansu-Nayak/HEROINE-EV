'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { loginAccount } from '@/lib/api/endpoints/auth';
import { ApiClientError } from '@/lib/api/errors';
import { useAuth } from '@/components/auth/AuthContext';
import { UnifiedOtpPanel } from '@/components/auth/UnifiedOtpPanel';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await loginAccount(email.trim(), password);
      await refreshUser();
      const next = searchParams.get('next');
      const safeNext =
        next && (next === '/account' || /^\/account\/[a-zA-Z0-9/_-]*$/.test(next))
          ? next
          : '/account';
      router.replace(safeNext);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to sign in right now. Try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="px-margin-mobile md:px-margin py-space-2xl flex flex-col items-center justify-center gap-6">
      <div className="w-full max-w-md p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-5">
        <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
          Owner Security // Session Auth
        </span>
        <h1 className="font-headline-md text-pure-white uppercase">Owner Portal Sign In</h1>
        <p className="text-xs text-telemetry-muted">
          Sign in with your verified HEROINE-EV rider account. Sessions are protected by HttpOnly
          server-managed cookies.
        </p>

        <form onSubmit={handleLogin} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="text-xs font-label-data uppercase text-telemetry-muted">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rider@heroine-ev.com"
              className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="login-password" className="text-xs font-label-data uppercase text-telemetry-muted">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
            />
          </div>
          {error && (
            <p role="alert" className="text-xs text-error">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Authenticating...' : 'Sign In to Owner Portal'}
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-telemetry-muted pt-2 border-t border-surface-border">
          <Link href="/account/register" className="hover:text-primary">
            Create Account
          </Link>
          <Link href="/account/forgot-password" className="hover:text-primary">
            Forgot Password?
          </Link>
        </div>
        <Link href="/" className="block text-center text-xs text-telemetry-muted hover:text-pure-white">
          ← Return to Public Flagship
        </Link>
      </div>

      <div className="w-full max-w-md">
        <UnifiedOtpPanel
          purpose="LOGIN"
          onVerified={async () => {
            await refreshUser();
            const next = searchParams.get('next');
            const safeNext =
              next && (next === '/account' || /^\/account\/[a-zA-Z0-9/_-]*$/.test(next))
                ? next
                : '/account';
            router.replace(safeNext);
          }}
        />
      </div>
    </div>
  );
}

export default function AccountLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center">
          <h1 className="font-headline-md text-pure-white uppercase">Owner Portal Sign In</h1>
          <p className="text-xs text-telemetry-muted mt-2">Loading...</p>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
