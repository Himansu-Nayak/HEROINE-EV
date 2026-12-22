'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { VEHICLES } from '@/data/vehicles';
import { calculateEmi, formatInr } from '@/lib/formatters';
import { Container } from '@/components/ui/Container';
import { StitchImage } from '@/components/ui/StitchImage';

const STATE_SUBSIDIES: Record<string, number> = {
  'Odisha (All 30 Districts)': 0,
  'Odisha (Bhubaneswar / Cuttack)': 0,
  'Odisha (Rourkela / Sambalpur)': 0,
  'Odisha (Berhampur / Puri)': 0,
};

export default function PricingPage() {
  const [selectedModelId, setSelectedModelId] = useState('pulse-s');
  const [stateName, setStateName] = useState('Odisha (All 30 Districts)');
  const [downPayment, setDownPayment] = useState(25000);
  const [tenureMonths, setTenureMonths] = useState(36);
  const [interestRate, setInterestRate] = useState(9.5);

  const selectedModel = VEHICLES.find((v) => v.id === selectedModelId) || VEHICLES[0];
  const subsidy = STATE_SUBSIDIES[stateName] || 0;
  const effectivePrice = Math.max(0, selectedModel.priceInr - subsidy);
  const { loanAmount, monthlyEmi, totalInterest, totalPayable } = calculateEmi(
    effectivePrice,
    downPayment,
    interestRate,
    tenureMonths
  );

  return (
    <div className="flex flex-col w-full bg-deep-black">
      <section className="py-space-2xl border-b border-surface-border bg-surface">
        <Container>
          <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
            Direct Transparent Allocation
          </span>
          <h1 className="font-display-hero text-[2.25rem] md:text-display-hero text-pure-white uppercase mt-2">
            Transparent Pricing &amp; Financing
          </h1>
          <p className="font-body-lg text-telemetry-muted max-w-2xl mt-3">
            Ex-showroom telemetry pricing, configurable state EV incentives (subject to regional
            policy verification), and real-time EMI calculation.
          </p>

          {/* 2025 Lineup Allocation */}
          <h2 className="font-headline-md text-pure-white uppercase mt-space-xl mb-space-md">
            2025 Lineup Allocation
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            {VEHICLES.map((v) => {
              const active = v.id === selectedModelId;
              return (
                <div
                  key={v.id}
                  onClick={() => setSelectedModelId(v.id)}
                  role="button"
                  tabIndex={0}
                  aria-pressed={active}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedModelId(v.id);
                    }
                  }}
                  className={`rounded-2xl bg-surface-dark border p-space-lg transition-all cursor-pointer ${
                    active ? 'border-primary halo-green' : 'border-surface-border hover:border-outline'
                  }`}
                >
                  <div className="h-44 rounded-xl overflow-hidden bg-pure-white p-3 flex items-center justify-center mb-4">
                    <StitchImage src={v.image} alt={v.alt} className="max-h-36 w-auto object-contain" />
                  </div>
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-headline-sm text-pure-white uppercase">{v.name}</h3>
                    <span className="font-headline-sm text-primary font-bold">{v.priceFormatted}</span>
                  </div>
                  <p className="text-xs text-telemetry-muted mt-1">{v.specs.range} · {v.specs.topSpeed}</p>
                </div>
              );
            })}
          </div>
        </Container>
      </section>

      {/* Interactive EMI Calculator */}
      <section className="py-space-2xl border-b border-surface-border bg-deep-black">
        <Container>
          <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mb-space-lg">
            Interactive EMI Calculator
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
            <div className="lg:col-span-7 p-space-lg rounded-2xl bg-surface-dark border border-surface-border flex flex-col gap-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="emi-model" className="font-label-data text-label-data uppercase text-telemetry-muted block mb-2">
                    Vehicle Model
                  </label>
                  <select
                    id="emi-model"
                    value={selectedModelId}
                    onChange={(e) => setSelectedModelId(e.target.value)}
                    className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                  >
                    {VEHICLES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} — {v.priceFormatted}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="emi-state" className="font-label-data text-label-data uppercase text-telemetry-muted block mb-2">
                    Registration Region
                  </label>
                  <select
                    id="emi-state"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full bg-surface-container-lowest border border-surface-border rounded-full px-4 py-2.5 text-pure-white outline-none focus:border-primary"
                  >
                    {Object.keys(STATE_SUBSIDIES).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <label htmlFor="emi-down" className="font-label-data text-label-data uppercase text-pure-white">
                    Down Payment
                  </label>
                  <span className="font-headline-sm text-primary font-mono">{formatInr(downPayment)}</span>
                </div>
                <input
                  id="emi-down"
                  type="range"
                  min={10000}
                  max={100000}
                  step={5000}
                  value={downPayment}
                  onChange={(e) => setDownPayment(Number(e.target.value))}
                  className="w-full accent-primary cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <label htmlFor="emi-tenure" className="font-label-data text-label-data uppercase text-pure-white">
                    Loan Tenure
                  </label>
                  <span className="font-headline-sm text-primary font-mono">{tenureMonths} Months</span>
                </div>
                <input
                  id="emi-tenure"
                  type="range"
                  min={12}
                  max={60}
                  step={6}
                  value={tenureMonths}
                  onChange={(e) => setTenureMonths(Number(e.target.value))}
                  className="w-full accent-primary cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <label htmlFor="emi-rate" className="font-label-data text-label-data uppercase text-pure-white">
                    Indicative Interest Rate (APR)
                  </label>
                  <span className="font-headline-sm text-secondary font-mono">{interestRate.toFixed(1)}%</span>
                </div>
                <input
                  id="emi-rate"
                  type="range"
                  min={7}
                  max={15}
                  step={0.5}
                  value={interestRate}
                  onChange={(e) => setInterestRate(Number(e.target.value))}
                  className="w-full accent-brand-pink cursor-pointer"
                />
              </div>
            </div>

            <div className="lg:col-span-5 p-space-xl rounded-2xl bg-surface-dark border border-primary/30 flex flex-col justify-between gap-6">
              <div>
                <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
                  Estimated Monthly Plan
                </span>
                <div className="font-display-hero text-[2.75rem] md:text-headline-lg text-pure-white mt-2">
                  {formatInr(monthlyEmi)}
                  <span className="text-base text-telemetry-muted font-normal"> /mo</span>
                </div>
                <p className="text-xs text-telemetry-muted mt-1">
                  Indicative prototype calculation for {selectedModel.name}. Final bank APR &amp; state
                  subsidy eligibility confirmed at dealership checkout.
                </p>

                <div className="mt-6 space-y-3 border-t border-surface-border pt-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-telemetry-muted">Ex-Showroom Base</span>
                    <span className="text-pure-white font-mono">{formatInr(selectedModel.priceInr)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-telemetry-muted">Indicative State Incentive</span>
                    <span className="text-primary font-mono">− {formatInr(subsidy)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-telemetry-muted">Principal Loan Amount</span>
                    <span className="text-pure-white font-mono">{formatInr(loanAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-telemetry-muted">Total Interest ({tenureMonths}m)</span>
                    <span className="text-pure-white font-mono">{formatInr(totalInterest)}</span>
                  </div>
                  <div className="flex justify-between border-t border-surface-border pt-3 font-bold">
                    <span className="text-pure-white">Total Estimated Outflow</span>
                    <span className="text-secondary font-mono">{formatInr(totalPayable)}</span>
                  </div>
                </div>
              </div>

              <Link
                href={`/reserve?model=${selectedModel.id}`}
                className="w-full py-3.5 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase tracking-widest text-center hover:bg-brand-pink transition-all"
              >
                Configure &amp; Reserve {selectedModel.name}
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Current Offers */}
      <section className="py-space-2xl bg-surface">
        <Container>
          <h2 className="font-headline-md text-pure-white uppercase mb-space-lg">
            Current Offers
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            {[
              {
                badge: 'CHARGING NETWORK (ROADMAP)',
                title: 'First-Year Network Onboarding',
                desc: 'Future charging and ownership benefit packages for early Pulse S reservations. Final terms are to be confirmed and no verified charging credits are currently offered.',
              },
              {
                badge: 'CORPORATE LEASE',
                title: 'Future Fleet Programme (Terms Pending)',
                desc: 'Corporate fleet and salary-sacrifice structures are planned. Final terms, finance partners and availability are not yet confirmed.',
              },
              {
                badge: 'EXCHANGE BONUS',
                title: 'ICE Trade-In Interest (Planned)',
                desc: 'A trade-in valuation programme for petrol two-wheelers is planned. No live appraisal, assured value or bonus is currently offered.',
              },
            ].map((offer) => (
              <div
                key={offer.title}
                className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="font-badge-pill text-badge-pill text-secondary uppercase">
                    {offer.badge}
                  </span>
                  <h3 className="font-headline-sm text-pure-white mt-2">{offer.title}</h3>
                  <p className="text-sm text-telemetry-muted mt-2">{offer.desc}</p>
                </div>
                <Link
                  href="/contact/inquiry?topic=Vehicle%20Inquiry"
                  className="text-xs font-label-data uppercase text-primary hover:underline"
                >
                  Enquire About Offers
                </Link>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Financial Partner Logos */}
      <section className="py-space-2xl bg-surface border-t border-surface-border">
        <Container>
          <div className="mb-space-lg">
            <span className="font-badge-pill text-badge-pill text-primary uppercase tracking-widest">
              Financing Ecosystem Reference
            </span>
            <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-md text-pure-white uppercase mt-1">
              Financial Partner Network
            </h2>
            <p className="text-sm text-telemetry-muted mt-1 max-w-2xl">
              Lender logos are shown as indicative ecosystem references only. No active partnership,
              rate or approval is claimed or guaranteed; financing availability is to be confirmed
              directly with the relevant lender.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { src: '/assets/finance/hdfc-bank.jpg', alt: 'HDFC Bank', w: 259, h: 91 },
              { src: '/assets/finance/icici-bank.jpg', alt: 'ICICI Bank', w: 354, h: 89 },
              { src: '/assets/finance/tvs-credit.jpg', alt: 'TVS Credit', w: 306, h: 84 },
              { src: '/assets/finance/home-credit.jpg', alt: 'Home Credit', w: 280, h: 97 },
              { src: '/assets/finance/hdb-financial-services.jpg', alt: 'HDB Financial Services', w: 278, h: 85 },
              { src: '/assets/finance/lazypay.jpg', alt: 'LazyPay', w: 306, h: 84 },
              { src: '/assets/finance/zestmoney.jpg', alt: 'ZestMoney', w: 243, h: 80 },
            ].map((partner) => (
              <div
                key={partner.src}
                className="rounded-xl bg-pure-white border border-surface-border p-3 h-20 flex items-center justify-center"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={partner.src}
                  alt={partner.alt}
                  width={partner.w}
                  height={partner.h}
                  loading="lazy"
                  className="max-h-11 w-auto object-contain"
                />
              </div>
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}
