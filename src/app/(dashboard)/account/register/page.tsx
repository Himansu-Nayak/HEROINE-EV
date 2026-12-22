'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { registerAccount } from '@/lib/api/endpoints/auth';
import { ApiClientError } from '@/lib/api/errors';

export default function AccountRegisterPage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [registered, setRegistered] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!firstName.trim() || !lastName.trim()) {
      setError('First and last name are required.');
      return;
    }
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptTerms) {
      setError('Please accept the Terms of Service and Privacy Policy.');
      return;
    }

    setSubmitting(true);
    try {
      await registerAccount({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
        acceptTerms,
      });
      setRegistered(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="px-margin-mobile md:px-margin py-space-2xl flex items-center justify-center">
      <div className="w-full max-w-lg p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-5">
        <span className="font-badge-pill text-badge-pill text-secondary uppercase tracking-widest">
          Rider Onboarding // Identity
        </span>
        <h1 className="font-headline-md text-pure-white uppercase">Create HEROINE-EV Account</h1>

        {registered ? (
          <div className="space-y-4 p-4 rounded-xl bg-surface-container-lowest border border-primary/40">
            <p className="text-sm text-pure-white font-semibold">Verification Pending</p>
            <p className="text-xs text-telemetry-muted">
              Your account has been created. Please verify your email address before signing in.
              (In local development, email tokens are queued in the backend DevEmailService outbox.)
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/account/verify-email"
                className="px-5 py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
              >
                Verify Email Token
              </Link>
              <Link
                href="/account/login"
                className="px-5 py-2.5 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase"
              >
                Back to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="reg-first" className="text-xs font-label-data uppercase text-telemetry-muted">
                  First Name
                </label>
                <input
                  id="reg-first"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="reg-last" className="text-xs font-label-data uppercase text-telemetry-muted">
                  Last Name
                </label>
                <input
                  id="reg-last"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-email" className="text-xs font-label-data uppercase text-telemetry-muted">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-phone" className="text-xs font-label-data uppercase text-telemetry-muted">
                Mobile Number (Optional)
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="reg-pass" className="text-xs font-label-data uppercase text-telemetry-muted">
                  Password (8–72 chars)
                </label>
                <input
                  id="reg-pass"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="reg-confirm" className="text-xs font-label-data uppercase text-telemetry-muted">
                  Confirm Password
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                />
              </div>
            </div>

            <label className="flex items-start gap-2 text-xs text-telemetry-muted cursor-pointer">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5 accent-primary"
              />
              <span>
                I accept the{' '}
                <Link href="/terms" className="text-primary underline">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link href="/privacy" className="text-primary underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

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
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}

        <Link href="/account/login" className="block text-center text-xs text-telemetry-muted hover:text-pure-white">
          Already registered? Sign In
        </Link>
      </div>
    </div>
  );
}
