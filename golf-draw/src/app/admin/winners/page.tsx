'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Trophy, CheckCircle, XCircle, DollarSign, Eye } from 'lucide-react';
import type { Winner } from '@/lib/types';

export default function AdminWinnersPage() {
  const supabase = createClient();
  const [winners, setWinners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => { fetchWinners(); }, []);

  const fetchWinners = async () => {
    const { data } = await supabase
      .from('winners')
      .select('*, profile:profiles(full_name, email), draw:draws(draw_month)')
      .order('created_at', { ascending: false });
    setWinners(data || []);
    setLoading(false);
  };

  const updateStatus = async (id: string, status: string) => {
    setProcessing(id);
    await fetch(`/api/admin/winners/${id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    setProcessing(null);
    fetchWinners();
  };

  const filtered = filter === 'all'
    ? winners
    : winners.filter(w => w.status === filter);

  const statusVariant = (s: string) => {
    switch (s) {
      case 'pending_verification': return 'warning' as const;
      case 'verified': return 'info' as const;
      case 'rejected': return 'danger' as const;
      case 'paid': return 'success' as const;
      default: return 'default' as const;
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Winners Management</h1>
        <p className="text-slate-500 mt-1">Verify submissions and manage payouts.</p>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {['all', 'pending_verification', 'verified', 'rejected', 'paid'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === f
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {f === 'all' ? 'All' : f.replace('_', ' ')}
            {f !== 'all' && (
              <span className="ml-1 text-xs">
                ({winners.filter(w => w.status === f).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Winners */}
      <Card>
        {loading ? (
          <div className="py-12 text-center text-slate-500">Loading...</div>
        ) : filtered.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filtered.map(winner => (
              <div key={winner.id} className="py-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
                      <Trophy className="h-6 w-6 text-amber-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">
                        {winner.profile?.full_name || winner.profile?.email}
                      </p>
                      <p className="text-sm text-slate-500">
                        {winner.match_count}-Number Match •{' '}
                        {new Date(winner.draw?.draw_month).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
                      </p>
                      <p className="text-lg font-bold text-emerald-600 mt-1">
                        {formatCurrency(winner.prize_amount_cents)}
                      </p>
                      {winner.proof_image_url && (
                        <a
                          href={winner.proof_image_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline mt-1"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Proof
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="text-right space-y-2">
                    <Badge variant={statusVariant(winner.status)}>
                      {winner.status.replace('_', ' ')}
                    </Badge>
                    <div className="flex gap-2 justify-end">
                      {winner.status === 'pending_verification' && (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            loading={processing === winner.id}
                            onClick={() => updateStatus(winner.id, 'verified')}
                          >
                            <CheckCircle className="h-3.5 w-3.5 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            loading={processing === winner.id}
                            onClick={() => updateStatus(winner.id, 'rejected')}
                          >
                            <XCircle className="h-3.5 w-3.5 mr-1" />
                            Reject
                          </Button>
                        </>
                      )}
                      {winner.status === 'verified' && (
                        <Button
                          size="sm"
                          loading={processing === winner.id}
                          onClick={() => updateStatus(winner.id, 'paid')}
                        >
                          <DollarSign className="h-3.5 w-3.5 mr-1" />
                          Mark Paid
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center text-slate-500">
            <Trophy className="h-16 w-16 text-slate-200 mx-auto mb-4" />
            <p>No winners found</p>
          </div>
        )}
      </Card>
    </div>
  );
}
