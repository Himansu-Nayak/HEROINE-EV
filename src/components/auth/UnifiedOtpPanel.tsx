'use client';

import React, { useState } from 'react';
import { ODISHA_DISTRICTS } from '@/data/odisha';
import { requestLoginOtp, verifyLoginOtp } from '@/lib/api/endpoints/auth';
import {
  LOCALE_STORAGE_KEY,
  ODISHA_UI_COPY,
  type HeroineLocale,
} from '@/lib/i18n/odisha-locales';

export function UnifiedOtpPanel({
  purpose = 'LOGIN',
  onVerified,
}: {
  purpose?: string;
  onVerified?: (identifier: string, districtId: string, verificationToken?: string) => void;
}) {
  const [locale, setLocale] = useState<HeroineLocale>('en');

  React.useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (saved === 'or') {
        setLocale('or');
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);
  const [districtId, setDistrictId] = useState('khordha');
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'identifier' | 'otp' | 'verified'>('identifier');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const otpInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (step === 'otp') {
      otpInputRef.current?.focus();
    }
  }, [step]);

  React.useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  const copy = ODISHA_UI_COPY[locale];

  function switchLocale(next: HeroineLocale) {
    setLocale(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    }
  }

  async function requestOtp() {
    setErrorMsg('');
    setStatusMsg('');
    const trimmed = identifier.trim();
    if (!trimmed) {
      setErrorMsg('Enter an email address or +91 mobile number.');
      return;
    }

    if (!trimmed.includes('@')) {
      setErrorMsg(
        'SMS OTP requires owner DLT & SMS provider approval. Please use Email OTP or password login.'
      );
      return;
    }

    setBusy(true);
    try {
      if (purpose === 'LOGIN') {
        await requestLoginOtp(trimmed);
        setStep('otp');
        setCooldownSec(60);
        setStatusMsg(
          'Verification request accepted. If an active verified account matches, a 6-digit sign-in code has been dispatched.'
        );
        return;
      }
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed, purpose }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        emailConfigured?: boolean;
        retryAfterSec?: number;
      };
      if (!res.ok) {
        if (res.status === 429 && typeof json.retryAfterSec === 'number' && json.retryAfterSec > 0) {
          setCooldownSec(Math.ceil(json.retryAfterSec));
        }
        setErrorMsg(json.error || 'Unable to send verification OTP.');
        return;
      }
      setStep('otp');
      setCooldownSec(60);
      setStatusMsg(
        json.emailConfigured === false
          ? 'Email provider not configured in this environment; OTP challenge created in safe mode (no email was delivered).'
          : 'Verification request accepted. If eligible, a 6-digit code has been dispatched to your inbox.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error && purpose === 'LOGIN' ? err.message : 'Network error sending verification code.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    await requestOtp();
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (!/^\d{6}$/.test(otp.trim())) {
      setErrorMsg('Enter the 6-digit verification code.');
      return;
    }

    setBusy(true);
    try {
      if (purpose === 'LOGIN') {
        await verifyLoginOtp(identifier.trim(), otp.trim());
        setStep('verified');
        setStatusMsg('Signed in successfully.');
        onVerified?.(identifier.trim(), districtId);
        return;
      }
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identifier.trim(), otpCode: otp.trim(), purpose }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        verificationToken?: string;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || 'Verification failed.');
        return;
      }
      setStep('verified');
      setStatusMsg('Identity verified.');
      onVerified?.(identifier.trim(), districtId, json.verificationToken);
    } catch (err) {
      setErrorMsg(err instanceof Error && purpose === 'LOGIN' ? err.message : 'Network error verifying OTP.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-mono text-[10px] uppercase text-primary block">
            Odisha Unified OTP // {purpose}
          </span>
          <h2 className="font-headline-sm text-base text-pure-white">{copy.loginHeading}</h2>
        </div>
        <div className="inline-flex rounded-full bg-deep-black border border-surface-border p-0.5" role="group" aria-label="Language selector">
          <button
            type="button"
            onClick={() => switchLocale('en')}
            aria-pressed={locale === 'en'}
            className={`px-2.5 py-1 rounded-full font-mono text-[10px] cursor-pointer ${
              locale === 'en' ? 'bg-primary text-deep-black font-bold' : 'text-telemetry-muted'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => switchLocale('or')}
            aria-pressed={locale === 'or'}
            className={`px-2.5 py-1 rounded-full font-mono text-[10px] cursor-pointer ${
              locale === 'or' ? 'bg-primary text-deep-black font-bold' : 'text-telemetry-muted'
            }`}
          >
            ଓଡ଼ିଆ
          </button>
        </div>
      </div>

      <p className="text-xs text-telemetry-muted">{copy.loginSubtitle}</p>

      <div>
        <label htmlFor="odisha-district-select" className="block text-[11px] font-label-data uppercase text-telemetry-muted mb-1">
          {copy.districtLabel}
        </label>
        <select
          id="odisha-district-select"
          value={districtId}
          onChange={(e) => setDistrictId(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
        >
          {ODISHA_DISTRICTS.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.odiaName}) — {d.primaryCity}
            </option>
          ))}
        </select>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-xs text-red-300">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div role="status" className="p-3 rounded-xl bg-primary/10 border border-primary/30 text-xs text-primary">
          {statusMsg}
        </div>
      )}

      {step === 'identifier' && (
        <form onSubmit={handleSendOtp} className="space-y-3 kml-panel-enter">
          <div>
            <label htmlFor="otp-identifier" className="block text-[11px] font-label-data uppercase text-telemetry-muted mb-1">
              {copy.identifierLabel}
            </label>
            <input
              id="otp-identifier"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="rider@example.com or +91 9876543210"
              className="w-full px-3 py-2.5 rounded-xl bg-deep-black border border-surface-border text-sm text-pure-white outline-none focus:border-primary"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {busy ? 'Sending...' : copy.sendOtp}
          </button>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={handleVerifyOtp} className="space-y-3 kml-panel-enter">
          <div>
            <label htmlFor="otp-code" className="block text-[11px] font-label-data uppercase text-telemetry-muted mb-1">
              {copy.otpLabel}
            </label>
            <input
              ref={otpInputRef}
              id="otp-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="6-digit code"
              className="w-full px-3 py-2.5 rounded-xl bg-deep-black border border-surface-border text-sm font-mono tracking-widest text-pure-white outline-none focus:border-primary"
            />
            <p className="text-[11px] text-telemetry-muted mt-1">{copy.expiryNote}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 py-2.5 rounded-full bg-secondary-container text-pure-white font-badge-pill text-xs uppercase cursor-pointer disabled:opacity-50"
            >
              {busy ? 'Verifying...' : copy.verifyOtp}
            </button>
            <button
              type="button"
              disabled={busy || cooldownSec > 0}
              onClick={requestOtp}
              className="px-4 py-2.5 rounded-full border border-surface-border text-xs text-pure-white hover:border-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {cooldownSec > 0 ? `Resend (${cooldownSec}s)` : 'Resend'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('identifier');
                setOtp('');
                setStatusMsg('');
                setErrorMsg('');
              }}
              className="px-4 py-2.5 rounded-full border border-surface-border text-xs text-telemetry-muted hover:text-pure-white cursor-pointer"
            >
              Change
            </button>
          </div>
        </form>
      )}

      <p className="text-[11px] text-telemetry-muted border-t border-surface-border pt-2">
        {copy.roadsideBanner}
      </p>
    </div>
  );
}
