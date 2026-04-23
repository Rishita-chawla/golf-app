'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Gift, Play, Eye, Zap, Calendar } from 'lucide-react';
import type { Draw } from '@/lib/types';

export default function AdminDrawsPage() {
  const supabase = createClient();
  const [draws, setDraws] = useState<Draw[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [simulating, setSimulating] = useState<string | null>(null);
  const [publishing, setPublishing] = useState<string | null>(null);

  // New draw form
  const [newDrawMonth, setNewDrawMonth] = useState('');
  const [newDrawLogic, setNewDrawLogic] = useState<'random' | 'algorithmic'>('random');

  useEffect(() => {
    fetchDraws();
  }, []);

  const fetchDraws = async () => {
    const { data } = await supabase
      .from('draws')
      .select('*')
      .order('draw_month', { ascending: false });
    setDraws((data as any) || []);
    setLoading(false);
  };

  const createDraw = async () => {
    if (!newDrawMonth) return;
    setCreating(true);

    const response = await fetch('/api/admin/draws', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        draw_month: `${newDrawMonth}-01`,
        draw_logic: newDrawLogic,
      }),
    });

    setCreating(false);
    if (response.ok) {
      setNewDrawMonth('');
      fetchDraws();
    }
  };

  const simulateDraw = async (drawId: string) => {
    setSimulating(drawId);
    await fetch(`/api/admin/draws/${drawId}/simulate`, { method: 'POST' });
    setSimulating(null);
    fetchDraws();
  };

  const publishDraw = async (drawId: string) => {
    if (!confirm('Publish this draw? Results will be visible to all users.')) return;
    setPublishing(drawId);
    await fetch(`/api/admin/draws/${drawId}/publish`, { method: 'POST' });
    setPublishing(null);
    fetchDraws();
  };

  const statusVariant = (s: string) => {
    switch (s) {
      case 'published': return 'success' as const;
      case 'simulated': return 'info' as const;
      default: return 'warning' as const;
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Draw Management</h1>
        <p className="text-slate-500 mt-1">Create, simulate, and publish monthly draws.</p>
      </div>

      {/* Create Draw */}
      <Card>
        <CardTitle className="mb-4">Create New Draw</CardTitle>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Month</label>
            <input
              type="month"
              value={newDrawMonth}
              onChange={(e) => setNewDrawMonth(e.target.value)}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <Select
            id="drawLogic"
            label="Draw Logic"
            value={newDrawLogic}
            onChange={(e) => setNewDrawLogic(e.target.value as any)}
            options={[
              { value: 'random', label: 'Random Generation' },
              { value: 'algorithmic', label: 'Algorithmic (Weighted)' },
            ]}
          />
          <Button onClick={createDraw} loading={creating} disabled={!newDrawMonth}>
            <Gift className="h-4 w-4 mr-2" />
            Create Draw
          </Button>
        </div>
      </Card>

      {/* Draws List */}
      <Card>
        <CardTitle className="mb-4">All Draws</CardTitle>
        {loading ? (
          <div className="py-12 text-center text-slate-500">Loading...</div>
        ) : draws.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {draws.map(draw => (
              <div key={draw.id} className="py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      <span className="font-semibold text-slate-900">
                        {new Date(draw.draw_month).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
                      </span>
                      <Badge variant={statusVariant(draw.status)}>{draw.status}</Badge>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-slate-500">
                      <span>Logic: {draw.draw_logic}</span>
                      <span>Pool: {formatCurrency(draw.total_prize_pool_cents)}</span>
                      {draw.jackpot_rollover_cents > 0 && (
                        <span className="text-amber-600">
                          +{formatCurrency(draw.jackpot_rollover_cents)} rollover
                        </span>
                      )}
                    </div>
                    {draw.winning_numbers.length > 0 && (
                      <div className="flex gap-2 mt-2">
                        {draw.winning_numbers.map((num, i) => (
                          <div
                            key={i}
                            className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-sm font-bold text-amber-700"
                          >
                            {num}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {draw.status === 'pending' && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={simulating === draw.id}
                        onClick={() => simulateDraw(draw.id)}
                      >
                        <Zap className="h-4 w-4 mr-1" />
                        Simulate
                      </Button>
                    )}
                    {draw.status === 'simulated' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          loading={simulating === draw.id}
                          onClick={() => simulateDraw(draw.id)}
                        >
                          <Zap className="h-4 w-4 mr-1" />
                          Re-simulate
                        </Button>
                        <Button
                          size="sm"
                          loading={publishing === draw.id}
                          onClick={() => publishDraw(draw.id)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Publish
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center text-slate-500">
            <Gift className="h-16 w-16 text-slate-200 mx-auto mb-4" />
            <p>No draws created yet</p>
          </div>
        )}
      </Card>
    </div>
  );
}
