'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  createAdminDealer,
  fetchAdminDealers,
  updateAdminDealerStatus,
  type DealerAdminView,
} from '@/lib/api/endpoints/admin';

export default function AdminDealersPage() {
  const [dealers, setDealers] = useState<DealerAdminView[]>([]);
  const [q, setQ] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'true' | 'false'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [operatingHours, setOperatingHours] = useState('10:00 AM - 8:00 PM Daily');
  const [flagship, setFlagship] = useState(false);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async (searchText: string, statusVal: 'all' | 'true' | 'false') => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdminDealers({
        q: searchText || undefined,
        active: statusVal === 'all' ? undefined : statusVal === 'true',
      });
      setDealers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dealers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      fetchAdminDealers({
        q: q || undefined,
        active: activeFilter === 'all' ? undefined : activeFilter === 'true',
      })
        .then((list) => {
          if (active) setDealers(list);
        })
        .catch((err) => {
          if (active) setError(err instanceof Error ? err.message : 'Unable to load dealers.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [q, activeFilter]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await createAdminDealer({ slug, name, city, address, phone, operatingHours, flagship });
      setShowCreate(false);
      setSlug('');
      setName('');
      setCity('');
      setAddress('');
      setPhone('');
      await reload(q, activeFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create dealer.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(dealer: DealerAdminView) {
    setError('');
    try {
      await updateAdminDealerStatus(dealer.id, !dealer.active);
      await reload(q, activeFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update dealer status.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-badge-pill text-[11px] text-[#16A66A] uppercase tracking-widest">
            Studio &amp; Dealer Network
          </span>
          <h1 className="font-headline-lg text-2xl sm:text-3xl text-pure-white uppercase mt-0.5">
            Dealer Operations
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="px-4 py-2 rounded-full bg-[#16A66A] text-deep-black font-badge-pill text-xs uppercase cursor-pointer"
        >
          {showCreate ? 'Cancel' : '+ Add Studio'}
        </button>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
          {error}
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreate} className="p-5 rounded-2xl bg-[#111111] border border-[#16A66A]/40 space-y-4">
          <h2 className="font-headline-sm text-pure-white uppercase">Create Dealer Studio</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <input required placeholder="Slug (e.g. bhubaneswar-patrapada)" value={slug} onChange={(e) => setSlug(e.target.value)} className="px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white" />
            <input required placeholder="Studio Name" value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white" />
            <input required placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white" />
            <input required placeholder="Address" value={address} onChange={(e) => setAddress(e.target.value)} className="px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white sm:col-span-2" />
            <input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white" />
            <input required placeholder="Operating Hours" value={operatingHours} onChange={(e) => setOperatingHours(e.target.value)} className="px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white sm:col-span-2" />
            <label className="flex items-center gap-2 text-pure-white">
              <input type="checkbox" checked={flagship} onChange={(e) => setFlagship(e.target.checked)} />
              Flagship Studio
            </label>
          </div>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-full bg-[#16A66A] text-deep-black font-badge-pill text-xs uppercase cursor-pointer">
            {saving ? 'Creating...' : 'Save Studio'}
          </button>
        </form>
      )}

      <div className="p-4 rounded-xl bg-[#111111] border border-surface-border flex flex-col sm:flex-row gap-3 justify-between">
        <input
          type="search"
          aria-label="Search dealers"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search dealer name, slug, or address..."
          className="flex-1 px-4 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-sm text-pure-white outline-none focus:border-[#16A66A]"
        />
        <div className="flex gap-2">
          {(['all', 'true', 'false'] as const).map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setActiveFilter(val)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-badge-pill uppercase cursor-pointer ${
                activeFilter === val
                  ? 'bg-[#16A66A] text-deep-black'
                  : 'bg-[#0E0E0E] border border-surface-border text-telemetry-muted'
              }`}
            >
              {val === 'all' ? 'All' : val === 'true' ? 'Active' : 'Inactive'}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-[#111111] border border-surface-border overflow-hidden">
        {loading && dealers.length === 0 ? (
          <div className="p-6 text-sm text-telemetry-muted">Loading dealers...</div>
        ) : dealers.length === 0 ? (
          <div className="p-8 text-center text-sm text-telemetry-muted">No studios found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0E0E0E] text-telemetry-muted uppercase font-label-data">
                <tr>
                  <th className="px-4 py-3">Studio</th>
                  <th className="px-4 py-3">City &amp; Address</th>
                  <th className="px-4 py-3">Hours &amp; Phone</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {dealers.map((d) => (
                  <tr key={d.id} className="hover:bg-surface-container-lowest">
                    <td className="px-4 py-3">
                      <span className="font-semibold text-pure-white block">{d.name}</span>
                      <span className="font-mono text-telemetry-muted">{d.slug}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-pure-white block">{d.city}</span>
                      <span className="text-telemetry-muted">{d.address}</span>
                    </td>
                    <td className="px-4 py-3 text-telemetry-muted">
                      <span className="block">{d.operatingHours}</span>
                      <span className="font-mono">{d.phone || '—'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full font-badge-pill text-[10px] uppercase border ${
                        d.active
                          ? 'bg-[#16A66A]/15 border-[#16A66A]/40 text-[#16A66A]'
                          : 'bg-red-500/15 border-red-500/40 text-red-300'
                      }`}>
                        {d.active ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Link
                        href={`/admin/dealers/${d.id}`}
                        className="inline-block px-3 py-1.5 rounded-full border border-surface-border text-pure-white hover:border-[#16A66A] text-[11px] font-badge-pill uppercase"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleActive(d)}
                        className="px-3 py-1.5 rounded-full border border-surface-border text-telemetry-muted hover:text-pure-white text-[11px] font-badge-pill uppercase cursor-pointer"
                      >
                        {d.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
