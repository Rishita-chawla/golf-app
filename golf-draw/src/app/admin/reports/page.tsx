import { createServerSupabaseClient } from '@/lib/supabase/server';
import { Card, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils';
import { Users, DollarSign, Heart, TrendingUp } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminReportsPage() {
  const supabase = createServerSupabaseClient();

  const [usersRes, subsRes, drawsRes, winnersRes, contributionsRes, scoresRes] = await Promise.all([
    supabase.from('profiles').select('created_at'),
    supabase.from('subscriptions').select('plan, status'),
    supabase.from('draws').select('*, draw_results:draw_results(*)').eq('status', 'published'),
    supabase.from('winners').select('match_count, prize_amount_cents, status'),
    supabase.from('charity_contributions').select('amount_cents, charity_id'),
    supabase.from('golf_scores').select('score'),
  ]);

  const users = usersRes.data || [];
  const subs = subsRes.data || [];
  const draws = drawsRes.data || [];
  const winners = winnersRes.data || [];
  const contributions = contributionsRes.data || [];
  const scores = scoresRes.data || [];

  const activeSubs = subs.filter(s => s.status === 'active');
  const monthlySubs = activeSubs.filter(s => s.plan === 'monthly').length;
  const yearlySubs = activeSubs.filter(s => s.plan === 'yearly').length;

  const totalPrizesPaid = winners
    .filter(w => w.status === 'paid')
    .reduce((sum, w) => sum + w.prize_amount_cents, 0);

  const totalCharityAmount = contributions.reduce((sum, c) => sum + c.amount_cents, 0);

  const avgScore = scores.length > 0
    ? (scores.reduce((sum, s) => sum + s.score, 0) / scores.length).toFixed(1)
    : '0';

  const winnersByMatch = [5, 4, 3].map(m => ({
    match: m,
    count: winners.filter(w => w.match_count === m).length,
    total: winners.filter(w => w.match_count === m).reduce((sum, w) => sum + w.prize_amount_cents, 0),
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reports & Analytics</h1>
        <p className="text-slate-500 mt-1">Platform-wide statistics and insights.</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Users</p>
              <p className="text-xl font-bold">{users.length}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Active Subscriptions</p>
              <p className="text-xl font-bold">{activeSubs.length}</p>
              <p className="text-xs text-slate-400">{monthlySubs} monthly · {yearlySubs} yearly</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <DollarSign className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Prizes Paid</p>
              <p className="text-xl font-bold">{formatCurrency(totalPrizesPaid)}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
              <Heart className="h-5 w-5 text-rose-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Charity Total</p>
              <p className="text-xl font-bold">{formatCurrency(totalCharityAmount)}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Draw Statistics */}
      <Card>
        <CardTitle className="mb-4">Draw Statistics</CardTitle>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-6 rounded-xl bg-slate-50">
            <p className="text-3xl font-bold text-slate-900">{draws.length}</p>
            <p className="text-sm text-slate-500 mt-1">Total Draws</p>
          </div>
          <div className="text-center p-6 rounded-xl bg-slate-50">
            <p className="text-3xl font-bold text-slate-900">{winners.length}</p>
            <p className="text-sm text-slate-500 mt-1">Total Winners</p>
          </div>
          <div className="text-center p-6 rounded-xl bg-slate-50">
            <p className="text-3xl font-bold text-slate-900">{avgScore}</p>
            <p className="text-sm text-slate-500 mt-1">Avg. Score</p>
          </div>
        </div>
      </Card>

      {/* Winners by Match Type */}
      <Card>
        <CardTitle className="mb-4">Winners by Match Type</CardTitle>
        <div className="space-y-4">
          {winnersByMatch.map(tier => (
            <div key={tier.match} className="flex items-center justify-between p-4 rounded-xl bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                  <span className="font-bold text-amber-700">{tier.match}</span>
                </div>
                <div>
                  <p className="font-medium text-slate-900">{tier.match}-Number Match</p>
                  <p className="text-sm text-slate-500">{tier.count} winners</p>
                </div>
              </div>
              <p className="font-semibold text-slate-900">{formatCurrency(tier.total)}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
