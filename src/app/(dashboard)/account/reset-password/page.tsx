'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { resetPassword } from '@/lib/api/endpoints/auth';
import { ApiClientError } from '@/lib/api/errors';

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const initializedRef = useRef(false);
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const urlToken = searchParams.get('token')?.trim();
    if (!urlToken || initializedRef.current) return;
    initializedRef.current = true;
    setToken(urlToken);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', '/account/reset-password');
    }
  }, [searchParams]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!token.trim()) {
      setError('Reset token is required.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await resetPassword(token.trim(), newPassword);
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to reset password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="px-margin-mobile md:px-margin py-space-2xl flex items-center justify-center">
      <div className="w-full max-w-md p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-5">
        <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
          Credential Recovery
        </span>
        <h1 className="font-headline-md text-pure-white uppercase">Reset Password</h1>

        {done ? (
          <div className="space-y-4">
            <p role="status" className="text-xs text-primary">
              Password updated and all active sessions revoked. Please sign in with your new password.
            </p>
            <Link
              href="/account/login"
              className="block text-center w-full py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1">
              <label htmlFor="reset-token" className="text-xs font-label-data uppercase text-telemetry-muted">
                Recovery Token
              </label>
              <input
                id="reset-token"
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="reset-new-pass" className="text-xs font-label-data uppercase text-telemetry-muted">
                New Password
              </label>
              <input
                id="reset-new-pass"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="reset-confirm-pass" className="text-xs font-label-data uppercase text-telemetry-muted">
                Confirm New Password
              </label>
              <input
                id="reset-confirm-pass"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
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
              disabled={busy}
              className="w-full py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Updating...' : 'Reset Password'}
            </button>
          </form>
        )}

        <Link href="/account/login" className="block text-center text-xs text-telemetry-muted hover:text-pure-white">
          ← Back to Sign In
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-telemetry-muted">Loading...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
