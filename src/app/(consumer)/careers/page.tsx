'use client';

import React, { useMemo, useState } from 'react';
import { CAREER_ROLES } from '@/data/ecosystem';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { StitchImage } from '@/components/ui/StitchImage';
import { careerApplicationSchema } from '@/lib/validation';

const DEPTS = [
  'All Roles',
  'HEROINE OS & Firmware',
  'Powertrain & Battery',
  'Industrial Design',
  'Charging Network Ops',
] as const;

export default function CareersPage() {
  const [dept, setDept] = useState<(typeof DEPTS)[number]>('All Roles');
  const [applyRoleId, setApplyRoleId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const roles = useMemo(
    () => CAREER_ROLES.filter((r) => dept === 'All Roles' || r.department === dept),
    [dept]
  );

  const selectedRole = CAREER_ROLES.find((r) => r.id === applyRoleId) || null;

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!applyRoleId || submitting) return;
    setError('');

    const payload = { roleId: applyRoleId, fullName, email, portfolioUrl, note };
    const check = careerApplicationSchema.safeParse(payload);
    if (!check.success) {
      setError(check.error.issues[0]?.message || 'Verify application details.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/careers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Application failed.');
        return;
      }
      setSubmittedId(data.applicationId);
      setNote('');
    } catch {
      setError('Network error submitting application.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col w-full bg-deep-black">
      <section className="py-space-2xl bg-surface border-b border-surface-border">
        <Container className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              CAREERS AT HEROINE-EV // MISSION-CRITICAL ENGINEERING
            </span>
            <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase leading-[1.05]">
              Build the Future of Mobility With Us.
            </h1>
            <p className="font-body-lg text-telemetry-muted">
              An interdisciplinary team of embedded systems architects, battery scientists,
              industrial designers, and software engineers building next-gen electric two-wheelers.
            </p>
          </div>
          <div className="lg:col-span-5 h-60 rounded-2xl overflow-hidden border border-surface-border">
            <StitchImage
              src="/images/stitch/62-high-tech-ev-powertrain-prototyping--0948ac53.jpg"
              alt="HEROINE-EV powertrain prototyping lab"
              priority
              className="w-full h-full object-cover"
            />
          </div>
        </Container>
      </section>

      <section className="py-space-2xl bg-deep-black">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-space-xl">
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase">
              Open Architecture Roles
            </h2>
            <div className="flex flex-wrap gap-2">
              {DEPTS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDept(d)}
                  className={`px-4 py-2 rounded-full font-badge-pill text-badge-pill uppercase cursor-pointer ${
                    dept === d
                      ? 'bg-primary text-deep-black'
                      : 'bg-surface-dark border border-surface-border text-telemetry-muted'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
            {roles.map((role) => (
              <div
                key={role.id}
                className="p-space-xl rounded-2xl bg-surface-dark border border-surface-border flex flex-col justify-between gap-6"
              >
                <div>
                  <span className="font-badge-pill text-[10px] text-primary uppercase">
                    {role.department} · {role.location} · {role.type}
                  </span>
                  <h3 className="font-headline-sm text-pure-white mt-2">{role.title}</h3>
                  <p className="text-sm text-telemetry-muted mt-2">{role.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setApplyRoleId(role.id);
                    setSubmittedId(null);
                    setError('');
                  }}
                  className="w-max px-6 py-2.5 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer hover:bg-primary-fixed"
                >
                  Apply Now →
                </button>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {selectedRole && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Apply for ${selectedRole.title}`}
          className="fixed inset-0 z-50 bg-deep-black/85 backdrop-blur-lg flex items-center justify-center p-4"
          onClick={() => setApplyRoleId(null)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-surface-dark border border-surface-border p-space-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-badge-pill text-[10px] text-primary uppercase">
                  Prototype Application // {selectedRole.department}
                </span>
                <h3 className="font-headline-sm text-pure-white mt-1">{selectedRole.title}</h3>
              </div>
              <button
                type="button"
                aria-label="Close application modal"
                onClick={() => setApplyRoleId(null)}
                className="p-1.5 text-telemetry-muted hover:text-pure-white cursor-pointer"
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>

            {submittedId ? (
              <div className="space-y-3">
                <p className="text-primary font-mono text-sm">
                  Application Reference: {submittedId}
                </p>
                <p className="text-sm text-on-surface-variant">
                  Captured in prototype mode. Production ATS webhook integration is pending.
                </p>
              </div>
            ) : (
              <form onSubmit={handleApply} className="space-y-4" noValidate>
                <input
                  aria-label="Full Name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                />
                <input
                  aria-label="Email Address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                />
                <input
                  aria-label="GitHub, LinkedIn, or Portfolio URL"
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://github.com/yourhandle (optional)"
                  className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                />
                <textarea
                  aria-label="Engineering project summary"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Describe a hardware, firmware, or software system you shipped..."
                  className="w-full bg-surface-container-lowest border border-surface-border rounded-2xl px-4 py-3 text-pure-white outline-none focus:border-primary"
                />
                {error && (
                  <div role="alert" className="p-3 rounded-xl bg-error-container/40 border border-error text-error text-sm">
                    {error}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Prototype Application'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
