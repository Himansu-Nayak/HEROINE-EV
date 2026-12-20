'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  changeCustomerPassword,
  fetchCustomerPreferences,
  fetchCustomerProfile,
  updateCustomerPreferences,
  updateCustomerProfile,
} from '@/lib/api/endpoints/account';
import {
  fetchActiveSessions,
  logoutAllSessions,
  type SessionView,
} from '@/lib/api/endpoints/auth';
import { ApiClientError } from '@/lib/api/errors';
import { useAuth } from '@/components/auth/AuthContext';

export default function AccountSettingsPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredCity, setPreferredCity] = useState('');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  const [sessions, setSessions] = useState<SessionView[]>([]);
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [whatsappUpdates, setWhatsappUpdates] = useState(false);
  const [smsUpdates, setSmsUpdates] = useState(false);
  const [prefMsg, setPrefMsg] = useState('');
  const [prefErr, setPrefErr] = useState('');
  const [stripLocation, setStripLocation] = useState(true);
  const [otaAutoInstall, setOtaAutoInstall] = useState(true);
  const [sentryAlerts, setSentryAlerts] = useState(true);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    fetchCustomerProfile()
      .then((p) => {
        setFirstName(p.firstName);
        setLastName(p.lastName);
        setPhone(p.phone || '');
        setPreferredCity(p.preferredCity || '');
      })
      .catch(() => {});

    fetchActiveSessions()
      .then(setSessions)
      .catch(() => {});

    fetchCustomerPreferences()
      .then((pref) => {
        setEmailUpdates(pref.emailUpdates);
        setWhatsappUpdates(pref.whatsappUpdates);
        setSmsUpdates(pref.smsUpdates);
      })
      .catch(() => {});
  }, []);

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    setProfileErr('');
    setProfileMsg('');
    try {
      await updateCustomerProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        preferredCity: preferredCity.trim(),
      });
      await refreshUser();
      setProfileMsg('Customer profile saved to PostgreSQL.');
    } catch (err) {
      setProfileErr(err instanceof ApiClientError ? err.message : 'Unable to save profile.');
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setPwErr('');
    setPwMsg('');
    try {
      await changeCustomerPassword(currentPassword, newPassword);
      await refreshUser();
      setPwMsg('Password updated. All active sessions revoked.');
      setTimeout(() => router.replace('/account/login'), 1000);
    } catch (err) {
      setPwErr(err instanceof ApiClientError ? err.message : 'Unable to update password.');
    }
  }

  async function handleLogoutAll() {
    await logoutAllSessions();
    await refreshUser();
    router.replace('/account/login');
  }

  return (
    <div className="px-margin-mobile md:px-margin py-space-xl space-y-6 max-w-3xl">
      <div>
        <span className="font-badge-pill text-badge-pill text-primary uppercase">
          Owner Portal // Data &amp; Privacy
        </span>
        <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
          Account, Security &amp; Telemetry
        </h1>
      </div>

      {/* Customer Profile */}
      <form
        onSubmit={handleProfileSave}
        className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-4"
      >
        <h2 className="font-headline-sm text-sm text-pure-white uppercase">Customer Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            aria-label="First Name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="First Name"
            className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2 text-sm text-pure-white outline-none focus:border-primary"
          />
          <input
            aria-label="Last Name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="Last Name"
            className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2 text-sm text-pure-white outline-none focus:border-primary"
          />
          <input
            aria-label="Phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile Number"
            className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2 text-sm text-pure-white outline-none focus:border-primary"
          />
          <input
            aria-label="Preferred City"
            value={preferredCity}
            onChange={(e) => setPreferredCity(e.target.value)}
            placeholder="Preferred City"
            className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2 text-sm text-pure-white outline-none focus:border-primary"
          />
        </div>
        {profileMsg && <p className="text-xs text-primary">{profileMsg}</p>}
        {profileErr && <p className="text-xs text-error">{profileErr}</p>}
        <button
          type="submit"
          className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
        >
          Save Profile
        </button>
      </form>

      {/* Change Password */}
      <form
        onSubmit={handlePasswordChange}
        className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-4"
      >
        <h2 className="font-headline-sm text-sm text-pure-white uppercase">Change Password</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            aria-label="Current Password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current Password"
            className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2 text-sm text-pure-white outline-none focus:border-primary"
          />
          <input
            aria-label="New Password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New Password (8–72 chars)"
            className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2 text-sm text-pure-white outline-none focus:border-primary"
          />
        </div>
        {pwMsg && <p className="text-xs text-primary">{pwMsg}</p>}
        {pwErr && <p className="text-xs text-error">{pwErr}</p>}
        <button
          type="submit"
          className="px-5 py-2 rounded-full border border-primary text-primary font-badge-pill text-badge-pill uppercase cursor-pointer hover:bg-primary hover:text-deep-black"
        >
          Update Password
        </button>
      </form>

      {/* Active Sessions */}
      <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline-sm text-sm text-pure-white uppercase">
            Active Sessions ({sessions.length})
          </h2>
          <button
            type="button"
            onClick={handleLogoutAll}
            className="px-4 py-1.5 rounded-full border border-error text-error font-badge-pill text-[10px] uppercase cursor-pointer hover:bg-error hover:text-pure-white"
          >
            Sign Out All Devices
          </button>
        </div>
        <div className="space-y-2">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="p-3 rounded-xl bg-surface-container-lowest border border-surface-border flex items-center justify-between gap-2 text-xs"
            >
              <span className="font-mono text-pure-white truncate max-w-md">
                {s.userAgent || 'Browser Session'}
              </span>
              {s.current && (
                <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary font-badge-pill text-[10px] uppercase">
                  Current
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Telemetry Toggles */}
      <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-5">
        {[
          {
            label: 'Zero-Tracking GPS Stripping',
            desc: 'Strip location coordinates before performance telemetry syncs to HEROINE OS Cloud.',
            val: stripLocation,
            set: setStripLocation,
          },
          {
            label: 'Over-the-Air (OTA) Firmware Pre-Stage',
            desc: 'Download verified HEROINE OS packages while docked on Wi-Fi.',
            val: otaAutoInstall,
            set: setOtaAutoInstall,
          },
          {
            label: 'Guardian Gyroscope Tamper Alerts',
            desc: 'Notify paired mobile key when unauthorized chassis tilt is detected.',
            val: sentryAlerts,
            set: setSentryAlerts,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between gap-4 pb-4 border-b border-surface-border last:border-0 last:pb-0"
          >
            <div>
              <h2 className="font-headline-sm text-sm text-pure-white">{item.label}</h2>
              <p className="text-xs text-telemetry-muted mt-1">{item.desc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={item.val}
              onClick={() => {
                item.set(!item.val);
                setSavedNotice('Preference updated in local prototype session.');
              }}
              className={`w-[52px] h-[28px] rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                item.val ? 'bg-primary-container' : 'bg-surface-border'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full transition-transform ${
                  item.val ? 'translate-x-6 bg-pure-white' : 'translate-x-0 bg-telemetry-muted'
                }`}
              />
            </button>
          </div>
        ))}
      </div>

      {savedNotice && <p className="text-xs font-mono text-primary">{savedNotice}</p>}

      {/* Communication Preferences */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setPrefErr('');
          setPrefMsg('');
          try {
            await updateCustomerPreferences({
              emailUpdates,
              whatsappUpdates,
              smsUpdates,
            });
            setPrefMsg('Communication preferences saved to PostgreSQL.');
          } catch (err) {
            setPrefErr(err instanceof ApiClientError ? err.message : 'Unable to save communication preferences.');
          }
        }}
        className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-4"
      >
        <div>
          <h2 className="font-headline-sm text-pure-white uppercase">Communication Preferences</h2>
          <p className="text-xs text-telemetry-muted mt-1">
            Manage optional channel updates. Essential booking and security notifications remain active.
          </p>
        </div>

        {prefErr && <p className="text-xs text-red-300">{prefErr}</p>}
        {prefMsg && <p className="text-xs font-mono text-primary">{prefMsg}</p>}

        <div className="space-y-3 text-xs">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-pure-white">Email Updates (Test rides, allocations &amp; studio news)</span>
            <input type="checkbox" checked={emailUpdates} onChange={(e) => setEmailUpdates(e.target.checked)} className="accent-primary" />
          </label>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-pure-white">WhatsApp Business Updates (Requires explicit opt-in)</span>
            <input type="checkbox" checked={whatsappUpdates} onChange={(e) => setWhatsappUpdates(e.target.checked)} className="accent-primary" />
          </label>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-pure-white">SMS Status Alerts (Requires explicit opt-in)</span>
            <input type="checkbox" checked={smsUpdates} onChange={(e) => setSmsUpdates(e.target.checked)} className="accent-primary" />
          </label>
          <div className="flex items-center justify-between gap-3 opacity-75">
            <span className="text-telemetry-muted">Essential Transactional &amp; Security Alerts (Always On)</span>
            <input type="checkbox" checked readOnly disabled />
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-xs uppercase cursor-pointer"
        >
          Save Preferences
        </button>
      </form>
    </div>
  );
}
