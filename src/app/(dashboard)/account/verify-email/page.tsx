'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { resendVerification, verifyEmail } from '@/lib/api/endpoints/auth';
import { ApiClientError } from '@/lib/api/errors';

export default function VerifyEmailPage() {
  const [token, setToken] = useState('');
  const [resendEmail, setResendEmail] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('');
    if (!token.trim()) {
      setError('Enter your verification token.');
      return;
    }
    setBusy(true);
    try {
      await verifyEmail(token.trim());
      setStatus('Email verified successfully. You may now sign in.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleResend(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('');
    if (!resendEmail.includes('@')) {
      setError('Enter a valid email address to resend.');
      return;
    }
    setBusy(true);
    try {
      await resendVerification(resendEmail.trim());
      setStatus('If an unverified account matches this email, verification instructions were sent.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to resend verification.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="px-margin-mobile md:px-margin py-space-2xl flex items-center justify-center">
      <div className="w-full max-w-md p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-6">
        <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
          Email Verification
        </span>
        <h1 className="font-headline-md text-pure-white uppercase">Verify Your Email</h1>

        <form onSubmit={handleVerify} className="space-y-3" noValidate>
          <label htmlFor="verify-token" className="text-xs font-label-data uppercase text-telemetry-muted">
            Verification Token
          </label>
          <input
            id="verify-token"
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste single-use verification token"
            className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
          >
            Verify Email
          </button>
        </form>

        <form onSubmit={handleResend} className="space-y-3 pt-4 border-t border-surface-border" noValidate>
          <label htmlFor="resend-email" className="text-xs font-label-data uppercase text-telemetry-muted">
            Need a new token?
          </label>
          <input
            id="resend-email"
            type="email"
            value={resendEmail}
            onChange={(e) => setResendEmail(e.target.value)}
            placeholder="rider@heroine-ev.com"
            className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase cursor-pointer hover:border-primary"
          >
            Resend Verification
          </button>
        </form>

        {status && <p className="text-xs text-primary">{status}</p>}
        {error && (
          <p role="alert" className="text-xs text-error">
            {error}
          </p>
        )}

        <Link href="/account/login" className="block text-center text-xs text-telemetry-muted hover:text-pure-white">
          ← Back to Sign In
        </Link>
      </div>
    </div>
  );
}
