'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { forgotPassword } from '@/lib/api/endpoints/auth';
import { ApiClientError } from '@/lib/api/errors';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      await forgotPassword(email.trim());
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to process request.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="px-margin-mobile md:px-margin py-space-2xl flex items-center justify-center">
      <div className="w-full max-w-md p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-5">
        <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
          Account Recovery
        </span>
        <h1 className="font-headline-md text-pure-white uppercase">Forgot Password</h1>

        {submitted ? (
          <div className="space-y-4">
            <p className="text-xs text-telemetry-muted">
              If an account matches the submitted information, recovery instructions will be sent.
            </p>
            <Link
              href="/account/reset-password"
              className="block text-center w-full py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
            >
              Enter Reset Token
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1">
              <label htmlFor="forgot-email" className="text-xs font-label-data uppercase text-telemetry-muted">
                Registered Email
              </label>
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rider@heroine-ev.com"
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
              className="w-full py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
            >
              {busy ? 'Sending...' : 'Request Reset Instructions'}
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
