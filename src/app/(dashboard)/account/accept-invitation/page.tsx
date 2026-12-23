'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { acceptInvitation } from '@/lib/api/endpoints/auth';
import { ApiClientError } from '@/lib/api/errors';

function AcceptInvitationForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [activatedEmail, setActivatedEmail] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!token.trim()) {
      setError('Invitation token is missing from the URL. Please open the full link from your email.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await acceptInvitation(token.trim(), password);
      setActivatedEmail(user.email);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to activate invitation. The link may have expired.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="px-margin-mobile md:px-margin py-space-2xl flex items-center justify-center">
      <div className="w-full max-w-md p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-5">
        <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
          Account Activation // Single-Use Invite
        </span>
        <h1 className="font-headline-md text-pure-white uppercase">Set Your Password</h1>

        {activatedEmail ? (
          <div className="space-y-4">
            <div role="status" className="p-4 rounded-xl bg-[#16A66A]/15 border border-[#16A66A]/40 text-sm text-[#16A66A]">
              Account activated for <span className="font-mono">{activatedEmail}</span>. You can now
              sign in with your new password.
            </div>
            <Link
              href="/account/login"
              className="block text-center w-full py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
            >
              Proceed to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <p className="text-xs text-telemetry-muted">
              Complete your HEROINE-EV staff or partner onboarding by choosing a strong password.
            </p>
            <div className="space-y-1.5">
              <label htmlFor="invite-password" className="text-xs font-label-data uppercase text-telemetry-muted">
                New Password
              </label>
              <input
                id="invite-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="invite-confirm" className="text-xs font-label-data uppercase text-telemetry-muted">
                Confirm Password
              </label>
              <input
                id="invite-confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter password"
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
              {submitting ? 'Activating Account...' : 'Activate Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center">
          <h1 className="font-headline-md text-pure-white uppercase">Set Your Password</h1>
          <p className="text-xs text-telemetry-muted mt-2">Loading...</p>
        </div>
      }
    >
      <AcceptInvitationForm />
    </Suspense>
  );
}
