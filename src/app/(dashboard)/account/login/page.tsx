'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AccountLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('aarav.mehta@demo.heroine-ev.local');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (otp.trim().length < 4) {
      setError('Enter any 4+ digit demo verification code (e.g. 4096) to preview Aura Portal.');
      return;
    }
    router.push('/account');
  }

  return (
    <div className="px-margin-mobile md:px-margin py-space-2xl flex items-center justify-center">
      <div className="w-full max-w-md p-space-xl rounded-2xl bg-surface-dark border border-surface-border space-y-5">
        <span className="font-badge-pill text-badge-pill text-primary uppercase">
          OAuth 2.0 / OIDC Prototype Boundary
        </span>
        <h1 className="font-headline-md text-pure-white uppercase">Aura Portal Sign In</h1>
        <p className="text-xs text-telemetry-muted">
          Prototype authentication view. Live identity provider integration (Auth0 / Cognito) is
          pending backend deployment.
        </p>

        <form onSubmit={handleLogin} className="space-y-4" noValidate>
          <input
            aria-label="Owner Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
          />
          <input
            aria-label="Demo OTP Code"
            type="text"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="Demo OTP (e.g. 4096)"
            className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
          />
          {error && <p className="text-xs text-error">{error}</p>}
          <button
            type="submit"
            className="w-full py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
          >
            Enter Demo Telemetry Portal
          </button>
        </form>

        <Link href="/" className="block text-center text-xs text-telemetry-muted hover:text-pure-white">
          ← Return to Public Flagship
        </Link>
      </div>
    </div>
  );
}
