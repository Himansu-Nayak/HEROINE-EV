'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  cancelMyTestRide,
  fetchMyReservations,
  fetchMyTestRides,
  rescheduleMyTestRide,
  type ReservationView,
  type TestRideView,
} from '@/lib/api/endpoints/business';

const RESCHEDULE_TIME_WINDOWS = [
  '09:30 AM (Preferred)',
  '11:00 AM (Preferred)',
  '01:30 PM (Preferred)',
  '03:30 PM (Preferred)',
  '05:30 PM (Preferred)',
];
import { ApiClientError } from '@/lib/api/errors';

export default function AccountBookingsPage() {
  const [testRides, setTestRides] = useState<TestRideView[]>([]);
  const [reservations, setReservations] = useState<ReservationView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [confirmCancelCode, setConfirmCancelCode] = useState<string | null>(null);
  const [cancellingCode, setCancellingCode] = useState<string | null>(null);
  const [rescheduleCode, setRescheduleCode] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState(RESCHEDULE_TIME_WINDOWS[1]);
  const [reschedulingCode, setReschedulingCode] = useState<string | null>(null);
  const [authRequired, setAuthRequired] = useState(false);

  async function handleRescheduleTestRide(passCode: string) {
    if (reschedulingCode || !rescheduleDate) return;
    setReschedulingCode(passCode);
    setError('');
    setStatusMessage('');
    try {
      const updated = await rescheduleMyTestRide(passCode, {
        slotDate: rescheduleDate,
        slotTime: rescheduleTime,
      });
      setTestRides((prev) =>
        prev.map((item) => (item.passCode === passCode ? updated : item))
      );
      setRescheduleCode(null);
      setStatusMessage(`Test ride ${passCode} rescheduled to ${updated.slotDate} · ${updated.slotTime}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reschedule test ride booking.');
    } finally {
      setReschedulingCode(null);
    }
  }

  async function handleCancelTestRide(passCode: string) {
    if (cancellingCode) return;
    setCancellingCode(passCode);
    setError('');
    setStatusMessage('');
    try {
      const updated = await cancelMyTestRide(passCode);
      setTestRides((prev) =>
        prev.map((item) => (item.passCode === passCode ? updated : item))
      );
      setConfirmCancelCode(null);
      setStatusMessage(`Test ride ${passCode} cancelled.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel test ride booking.');
    } finally {
      setCancellingCode(null);
    }
  }

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    setAuthRequired(false);
    try {
      const [rides, resList] = await Promise.all([
        fetchMyTestRides(),
        fetchMyReservations(),
      ]);
      setTestRides(rides);
      setReservations(resList);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setAuthRequired(true);
        setError('Please sign in to view your personal test rides and reservations.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load bookings from server.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchMyTestRides(), fetchMyReservations()])
      .then(([rides, resList]) => {
        if (!active) return;
        setTestRides(rides);
        setReservations(resList);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 401) {
          setAuthRequired(true);
          setError('Please sign in to view your personal test rides and reservations.');
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load bookings from server.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="px-margin-mobile md:px-margin py-space-xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-badge-pill text-badge-pill text-primary uppercase">
            Owner Portal // Orders &amp; Rides
          </span>
          <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
            Orders &amp; Test Rides
          </h1>
        </div>
        <button
          type="button"
          onClick={loadBookings}
          disabled={loading}
          className="px-4 py-2 rounded-full border border-surface-border text-pure-white font-badge-pill text-badge-pill uppercase hover:border-primary disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="p-4 rounded-xl bg-surface-dark border border-surface-border flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <span className="font-mono uppercase text-primary block">
            Allocation &amp; Payment Lifecycle
          </span>
          <p className="text-telemetry-muted mt-0.5">
            Active holds remain in <span className="font-mono text-pure-white">HELD</span> status without online payment until studio confirmation and gateway activation.
          </p>
        </div>
        <Link
          href="/vehicles/configure"
          className="px-4 py-2 rounded-full border border-surface-border text-pure-white font-badge-pill text-[11px] uppercase hover:border-primary"
        >
          Configure New Build
        </Link>
      </div>

      {statusMessage && (
        <div role="status" className="p-4 rounded-xl bg-primary/10 border border-primary/30 text-sm text-primary">
          {statusMessage}
        </div>
      )}

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 flex flex-wrap items-center justify-between gap-3">
          <p className="text-red-300 text-sm">{error}</p>
          <div className="flex gap-2">
            {authRequired ? (
              <Link
                href="/account/login"
                className="px-4 py-1.5 rounded-full bg-primary text-deep-black font-badge-pill text-xs uppercase"
              >
                Sign In
              </Link>
            ) : (
              <button
                type="button"
                onClick={loadBookings}
                className="px-4 py-1.5 rounded-full bg-primary text-deep-black font-badge-pill text-xs uppercase cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border text-sm text-telemetry-muted">
          Loading your test rides and vehicle allocations...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
          <section aria-labelledby="test-rides-heading" className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="test-rides-heading" className="font-badge-pill text-[11px] text-secondary uppercase">
                TEST RIDE PASSES ({testRides.length})
              </h2>
            </div>

            {testRides.length > 0 ? (
              <div className="space-y-3">
                {testRides.map((tr) => (
                  <div
                    key={tr.id}
                    className="p-4 rounded-xl bg-surface-container-lowest border border-surface-border text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap justify-between gap-2 font-mono">
                      <span className="text-primary">{tr.passCode}</span>
                      <span className="px-2 py-0.5 rounded-full bg-primary/15 border border-primary/40 text-primary uppercase text-[10px]">
                        Status: {tr.status}
                      </span>
                    </div>
                    <p className="text-pure-white font-semibold text-sm">{tr.vehicleName}</p>
                    <p className="text-telemetry-muted">
                      {tr.locationName} ({tr.city}) · {tr.slotDate} · {tr.slotTime}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <Link
                        href={`/test-ride/pass?code=${encodeURIComponent(tr.passCode)}`}
                        className="inline-block text-[11px] font-label-data uppercase text-primary hover:underline"
                      >
                        View Boarding Pass →
                      </Link>
                      {tr.status === 'SCHEDULED' && (
                        confirmCancelCode === tr.passCode ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={cancellingCode === tr.passCode}
                              onClick={() => handleCancelTestRide(tr.passCode)}
                              className="px-3 py-1 rounded-full bg-red-500/20 border border-red-500/50 text-red-200 font-badge-pill text-[10px] uppercase cursor-pointer disabled:opacity-50"
                            >
                              {cancellingCode === tr.passCode ? 'Cancelling...' : 'Confirm Cancel'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelCode(null)}
                              className="px-3 py-1 rounded-full border border-surface-border text-telemetry-muted font-badge-pill text-[10px] uppercase hover:text-pure-white cursor-pointer"
                            >
                              Keep
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmCancelCode(null);
                                setRescheduleCode(rescheduleCode === tr.passCode ? null : tr.passCode);
                                setRescheduleDate(tr.slotDate);
                                setRescheduleTime(tr.slotTime);
                              }}
                              className="px-3 py-1 rounded-full border border-surface-border text-telemetry-muted font-badge-pill text-[10px] uppercase hover:border-primary hover:text-primary cursor-pointer"
                            >
                              Reschedule
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleCode(null);
                                setConfirmCancelCode(tr.passCode);
                              }}
                              className="px-3 py-1 rounded-full border border-surface-border text-telemetry-muted font-badge-pill text-[10px] uppercase hover:border-red-400 hover:text-red-300 cursor-pointer"
                            >
                              Cancel Ride
                            </button>
                          </div>
                        )
                      )}
                    </div>
                    {rescheduleCode === tr.passCode && tr.status === 'SCHEDULED' && (
                      <div className="mt-2 pt-3 border-t border-surface-border space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <label className="block space-y-1">
                            <span className="text-[10px] font-label-data uppercase text-telemetry-muted">New Date</span>
                            <input
                              type="date"
                              value={rescheduleDate}
                              onChange={(e) => setRescheduleDate(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-surface-dark border border-surface-border text-pure-white text-xs outline-none focus:border-primary"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-[10px] font-label-data uppercase text-telemetry-muted">Preferred Window</span>
                            <select
                              value={rescheduleTime}
                              onChange={(e) => setRescheduleTime(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-surface-dark border border-surface-border text-pure-white text-xs outline-none focus:border-primary"
                            >
                              {RESCHEDULE_TIME_WINDOWS.map((slot) => (
                                <option key={slot} value={slot}>
                                  {slot}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={reschedulingCode === tr.passCode || !rescheduleDate}
                            onClick={() => handleRescheduleTestRide(tr.passCode)}
                            className="px-3 py-1 rounded-full bg-primary text-deep-black font-badge-pill text-[10px] uppercase cursor-pointer disabled:opacity-50"
                          >
                            {reschedulingCode === tr.passCode ? 'Saving...' : 'Save New Slot'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRescheduleCode(null)}
                            className="px-3 py-1 rounded-full border border-surface-border text-telemetry-muted font-badge-pill text-[10px] uppercase hover:text-pure-white cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <p className="font-headline-sm text-pure-white">No Test Rides Scheduled</p>
                <p className="text-sm text-telemetry-muted">
                  Schedule your studio or doorstep test ride to generate a digital boarding pass.
                </p>
              </div>
            )}

            <Link
              href="/test-ride/book"
              className="inline-block px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
            >
              Book Test Ride
            </Link>
          </section>

          <section aria-labelledby="reservations-heading" className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="reservations-heading" className="font-badge-pill text-[11px] text-primary uppercase">
                VEHICLE ALLOCATIONS ({reservations.length})
              </h2>
            </div>

            {reservations.length > 0 ? (
              <div className="space-y-3">
                {reservations.map((res) => (
                  <div
                    key={res.id}
                    className="p-4 rounded-xl bg-surface-container-lowest border border-surface-border text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap justify-between gap-2 font-mono">
                      <span className="text-secondary">{res.reservationCode}</span>
                      <span className="px-2 py-0.5 rounded-full bg-secondary-container/30 border border-secondary/40 text-pure-white uppercase text-[10px]">
                        Status: {res.status}
                      </span>
                    </div>
                    <p className="text-pure-white font-semibold text-sm">
                      {res.vehicleName} ({res.colorwaySlug})
                    </p>
                    <p className="text-telemetry-muted">
                      Delivery City: {res.city} · Created {new Date(res.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <p className="font-headline-sm text-pure-white">No Active Reservations</p>
                <p className="text-sm text-telemetry-muted">
                  Place a non-payment allocation hold for Pulse S, Apex GT, or Veloce Urban.
                </p>
              </div>
            )}

            <Link
              href="/reserve"
              className="inline-block px-5 py-2 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase"
            >
              Reserve Chassis
            </Link>
          </section>
        </div>
      )}
    </div>
  );
}
