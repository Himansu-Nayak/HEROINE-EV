'use client';

import React, { useState } from 'react';
import { VEHICLES } from '@/data/vehicles';
import { SERVICE_CENTRES } from '@/data/ecosystem';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import { serviceBookingSchema } from '@/lib/validation';

const SERVICE_TYPES = [
  'Periodic Telemetry & Brake Inspection',
  'HyperDrive™ Battery Cell Health Audit',
  'Doorstep Mobile Maintenance Van',
  'Firmware / CAN-FD Diagnostic Check',
];

export default function ServiceBookPage() {
  const [vehicleModel, setVehicleModel] = useState(VEHICLES[0].name);
  const [registrationOrVin, setRegistrationOrVin] = useState('');
  const [serviceType, setServiceType] = useState(SERVICE_TYPES[0]);
  const [centreName, setCentreName] = useState(SERVICE_CENTRES[0].name);
  const [date, setDate] = useState('2026-12-06');
  const [timeSlot, setTimeSlot] = useState('10:00 AM');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [ticket, setTicket] = useState<{ ticketId: string; notice: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || ticket) return;
    setError('');

    const payload = {
      vehicleModel,
      registrationOrVin,
      serviceType,
      centreName,
      date,
      timeSlot,
      fullName,
      phone,
      email,
      notes,
    };

    const check = serviceBookingSchema.safeParse(payload);
    if (!check.success) {
      setError(check.error.issues[0]?.message || 'Please complete all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/service-bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not schedule service.');
        return;
      }
      setTicket({ ticketId: data.ticketId, notice: data.notice });
    } catch {
      setError('Network error submitting service request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col w-full bg-deep-black py-space-2xl">
      <Container>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-start mb-space-xl">
          <div className="lg:col-span-7">
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              After-Sales Scheduling // Prototype Flow
            </span>
            <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase mt-1">
              Care That Keeps You Moving.
            </h1>
            <p className="text-telemetry-muted mt-2">
              Submit a service request for central Odisha coordination or request mobile service follow-up.
            </p>
          </div>
          <div className="lg:col-span-5 h-44 rounded-2xl overflow-hidden border border-surface-border">
            <StitchImage
              src="/images/stitch/38-close-up-of-an-ev-technician-inspect-b01199e4.jpg"
              alt="HEROINE Hyper-Service Diagnostic Bay"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="p-space-lg lg:p-space-xl rounded-2xl bg-surface-dark border border-surface-border">
          {ticket ? (
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 text-primary font-badge-pill text-badge-pill uppercase">
                <Icon name="check_circle" className="text-[16px]" /> Prototype Service Scheduled
              </span>
              <h2 className="font-headline-md text-pure-white uppercase">
                Service Ticket: {ticket.ticketId}
              </h2>
              <p className="text-sm text-on-surface-variant">{ticket.notice}</p>
              <button
                type="button"
                onClick={() => setTicket(null)}
                className="px-6 py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
              >
                Schedule Another Service
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-8" noValidate>
              {/* Step 1 & 2 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h2 className="font-headline-sm text-pure-white uppercase mb-3">
                    1. Select Your Vehicle
                  </h2>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {VEHICLES.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVehicleModel(v.name)}
                        className={`px-4 py-2 rounded-full border font-badge-pill text-badge-pill uppercase cursor-pointer ${
                          vehicleModel === v.name
                            ? 'border-primary bg-primary text-deep-black'
                            : 'border-surface-border text-pure-white'
                        }`}
                      >
                        {v.name}
                      </button>
                    ))}
                  </div>
                  <label htmlFor="svc-vin" className="font-label-data text-xs uppercase text-telemetry-muted block mb-1">
                    Registration or Chassis VIN
                  </label>
                  <input
                    id="svc-vin"
                    type="text"
                    value={registrationOrVin}
                    onChange={(e) => setRegistrationOrVin(e.target.value)}
                    placeholder="OD registration or HRN-EV-2025..."
                    className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <h2 className="font-headline-sm text-pure-white uppercase mb-3">
                    2. Service Requirement
                  </h2>
                  <div className="grid grid-cols-1 gap-2">
                    {SERVICE_TYPES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setServiceType(st)}
                        className={`p-3 rounded-xl border text-left text-sm cursor-pointer ${
                          serviceType === st
                            ? 'border-primary bg-primary/10 text-pure-white'
                            : 'border-surface-border bg-surface-container-lowest text-telemetry-muted'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Step 3 & 4 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 border-t border-surface-border">
                <div>
                  <label htmlFor="svc-centre" className="font-label-data text-xs uppercase text-telemetry-muted block mb-1.5">
                    3. Service Desk (Centre Assigned After Enquiry)
                  </label>
                  <select
                    id="svc-centre"
                    value={centreName}
                    onChange={(e) => setCentreName(e.target.value)}
                    className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                  >
                    {SERVICE_CENTRES.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name} ({c.city})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="svc-date" className="font-label-data text-xs uppercase text-telemetry-muted block mb-1.5">
                    4. Date
                  </label>
                  <input
                    id="svc-date"
                    type="date"
                    value={date}
                    min="2026-11-30"
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label htmlFor="svc-slot" className="font-label-data text-xs uppercase text-telemetry-muted block mb-1.5">
                    Time Slot
                  </label>
                  <select
                    id="svc-slot"
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                  >
                    {['10:00 AM', '12:00 PM', '02:30 PM', '04:30 PM'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Step 5 */}
              <div className="pt-6 border-t border-surface-border space-y-4">
                <h2 className="font-headline-sm text-pure-white uppercase">5. Customer Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input
                    aria-label="Full Name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                  />
                  <input
                    aria-label="Mobile Number"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit Mobile Number"
                    className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                  />
                  <input
                    aria-label="Email Address"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    className="bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                  />
                </div>
                <textarea
                  aria-label="Diagnostic notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional notes (brake feel, regen tuning, firmware version)..."
                  className="w-full bg-surface-container-lowest border border-surface-border rounded-2xl px-4 py-3 text-pure-white outline-none focus:border-primary"
                />
              </div>

              {error && (
                <div role="alert" className="p-3 rounded-xl bg-error-container/40 border border-error text-error text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="px-space-xl py-3.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase tracking-widest hover:bg-primary-fixed cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Scheduling...' : 'Confirm Prototype Service Slot'}
              </button>
            </form>
          )}
        </div>
      </Container>
    </div>
  );
}
