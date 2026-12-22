'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  fetchAdminDealerById,
  updateAdminDealer,
  type DealerAdminView,
} from '@/lib/api/endpoints/admin';

export default function AdminDealerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [dealer, setDealer] = useState<DealerAdminView | null>(null);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [operatingHours, setOperatingHours] = useState('');
  const [flagship, setFlagship] = useState(false);
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let mounted = true;
    fetchAdminDealerById(id)
      .then((d) => {
        if (!mounted) return;
        setDealer(d);
        setName(d.name);
        setCity(d.city);
        setAddress(d.address);
        setPhone(d.phone || '');
        setOperatingHours(d.operatingHours);
        setFlagship(d.flagship);
        setActive(d.active);
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Unable to load dealer.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [id]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const updated = await updateAdminDealer(id, {
        name,
        city,
        address,
        phone,
        operatingHours,
        flagship,
        active,
      });
      setDealer(updated);
      setNotice('Dealer profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update dealer.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="p-6 text-sm text-telemetry-muted">Loading studio record...</div>;
  if (!dealer) return <div className="p-6 text-sm text-red-300">{error || 'Dealer not found.'}</div>;

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <Link href="/admin/dealers" className="text-xs font-label-data uppercase text-[#16A66A] hover:underline">
          ← Back to Dealers
        </Link>
        <h1 className="font-headline-lg text-2xl text-pure-white uppercase mt-1">{dealer.name}</h1>
        <p className="text-xs font-mono text-telemetry-muted">Slug: {dealer.slug}</p>
      </div>

      {error && <div role="alert" className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">{error}</div>}
      {notice && <div role="status" className="p-3.5 rounded-xl bg-[#16A66A]/15 border border-[#16A66A]/40 text-[#16A66A] text-sm">{notice}</div>}

      <form onSubmit={handleSave} className="p-6 rounded-2xl bg-[#111111] border border-surface-border space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-telemetry-muted uppercase mb-1">Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white" />
          </div>
          <div>
            <label className="block text-xs text-telemetry-muted uppercase mb-1">City</label>
            <input required value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-telemetry-muted uppercase mb-1">Address</label>
            <input required value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white" />
          </div>
          <div>
            <label className="block text-xs text-telemetry-muted uppercase mb-1">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white" />
          </div>
          <div>
            <label className="block text-xs text-telemetry-muted uppercase mb-1">Operating Hours</label>
            <input required value={operatingHours} onChange={(e) => setOperatingHours(e.target.value)} className="w-full px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white" />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={flagship} onChange={(e) => setFlagship(e.target.checked)} />
            Flagship Studio
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Active in Public Directory
          </label>
        </div>

        <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-full bg-[#16A66A] text-deep-black font-badge-pill text-xs uppercase cursor-pointer">
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
