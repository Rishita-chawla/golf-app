'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Charity } from '@/lib/types';
import { Suspense } from 'react';

function DonatePageContent() {
  const supabase = createClient();
  const searchParams = useSearchParams();
  const charitySlug = searchParams.get('charity');
  const success = searchParams.get('success') === 'true';
  const canceled = searchParams.get('canceled') === 'true';

  const [charities, setCharities] = useState<Charity[]>([]);
  const [charityId, setCharityId] = useState('');
  const [amount, setAmount] = useState('10');
  const [donorName, setDonorName] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from('charities')
        .select('*')
        .eq('is_active', true)
        .order('name');
      const rows = (data as Charity[]) || [];
      setCharities(rows);
      if (rows.length === 0) return;
      const fromSlug = charitySlug ? rows.find((c) => c.slug === charitySlug) : null;
      setCharityId(fromSlug?.id || rows[0].id);
    };
    load();
  }, [charitySlug, supabase]);

  const selectedCharity = useMemo(
    () => charities.find((charity) => charity.id === charityId),
    [charities, charityId]
  );

  const submitDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const response = await fetch('/api/stripe/donate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        charityId,
        amount: Number(amount),
        donorName,
        donorEmail,
        isAnonymous,
      }),
    });
    const data = await response.json();
    if (!response.ok || !data.url) {
      setError(data.error || 'Unable to start donation checkout.');
      setLoading(false);
      return;
    }
    window.location.href = data.url;
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-gradient-to-b from-white to-slate-50 py-14">
        <div className="mx-auto max-w-2xl px-4">
          <Card>
            <h1 className="text-2xl font-bold text-slate-900">Make an independent donation</h1>
            <p className="mt-2 text-sm text-slate-600">
              Support a charity directly, independent of your subscription.
            </p>

            {success && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                Donation successful. Thank you for your support.
              </div>
            )}
            {canceled && (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
                Donation canceled. No payment was taken.
              </div>
            )}

            <form onSubmit={submitDonation} className="mt-6 space-y-4">
              <div>
                <label htmlFor="charity" className="mb-1 block text-sm font-medium text-slate-700">Charity</label>
                <select
                  id="charity"
                  value={charityId}
                  onChange={(e) => setCharityId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                  required
                >
                  {charities.map((charity) => (
                    <option key={charity.id} value={charity.id}>{charity.name}</option>
                  ))}
                </select>
                {selectedCharity?.short_description && (
                  <p className="mt-1 text-xs text-slate-500">{selectedCharity.short_description}</p>
                )}
              </div>

              <div>
                <label htmlFor="amount" className="mb-1 block text-sm font-medium text-slate-700">Amount (GBP)</label>
                <input
                  id="amount"
                  type="number"
                  min={1}
                  step={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="donorName" className="mb-1 block text-sm font-medium text-slate-700">Name (optional)</label>
                  <input
                    id="donorName"
                    type="text"
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="donorEmail" className="mb-1 block text-sm font-medium text-slate-700">Email (optional)</label>
                  <input
                    id="donorEmail"
                    type="email"
                    value={donorEmail}
                    onChange={(e) => setDonorEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Donate anonymously
              </label>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
              )}

              <Button type="submit" className="w-full" loading={loading}>
                Continue to secure payment
              </Button>
            </form>
          </Card>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function DonatePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <DonatePageContent />
    </Suspense>
  );
}
