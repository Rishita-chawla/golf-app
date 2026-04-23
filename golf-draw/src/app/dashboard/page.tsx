export const dynamic = 'force-dynamic';

import { createServerSupabaseClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Card, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Target, Heart, Gift, Trophy, Calendar, TrendingUp } from 'lucide-react';
import Link from 'next/link';

export default async function DashboardPage() {
  const supabase = createServerSupabaseClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  const { data: scores } = await supabase
    .from('golf_scores')
    .select('*')
    .eq('user_id', user.id)
    .order('played_date', { ascending: false })
    .limit(5);

  const { data: userCharity } = await supabase
    .from('user_charities')
    .select('*, charity:charities(*)')
    .eq('user_id', user.id)
    .single();

  const { data: winners } = await supabase
    .from('winners')
    .select('*')
    .eq('user_id', user.id);

  const totalWinnings = winners?.reduce((sum, w) => sum + w.prize_amount_cents, 0) ?? 0;
  const pendingPayouts = winners?.filter(w => w.status !== 'paid').reduce((sum, w) => sum + w.prize_amount_cents, 0) ?? 0;

  const statusVariant = (s: string) => {
    switch (s) {
      case 'active': return 'success';
      case 'past_due': return 'warning';
      case 'canceled':
      case 'lapsed': return 'danger';
      default: return 'default';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome back, {profile?.full_name || 'Golfer'}
        </h1>
        <p className="text-slate-500 mt-1">Here&apos;s your overview</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Subscription */}
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-slate-500">Subscription</p>
              <p className="text-lg font-semibold mt-1">
                {subscription ? subscription.plan : 'Inactive'}
              </p>
              {subscription?.current_period_end && (
                <p className="text-xs text-slate-400 mt-1">
                  Renews {formatDate(subscription.current_period_end)}
                </p>
              )}
            </div>
            <Badge variant={subscription ? statusVariant(subscription.status) : 'danger'}>
              {subscription?.status || 'none'}
            </Badge>
          </div>
        </Card>

        {/* Scores */}
        <Link href="/dashboard/scores">
          <Card hover>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Target className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Scores Entered</p>
                <p className="text-lg font-semibold">{scores?.length ?? 0} / 5</p>
              </div>
            </div>
          </Card>
        </Link>

        {/* Charity */}
        <Link href="/dashboard/charity">
          <Card hover>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <Heart className="h-5 w-5 text-rose-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">My Charity</p>
                <p className="text-lg font-semibold truncate">
                  {(userCharity as any)?.charity?.name || 'Not selected'}
                </p>
              </div>
            </div>
          </Card>
        </Link>

        {/* Winnings */}
        <Link href="/dashboard/winnings">
          <Card hover>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
                <Trophy className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Total Won</p>
                <p className="text-lg font-semibold">{formatCurrency(totalWinnings)}</p>
                {pendingPayouts > 0 && (
                  <p className="text-xs text-amber-600">{formatCurrency(pendingPayouts)} pending</p>
                )}
              </div>
            </div>
          </Card>
        </Link>
      </div>

      {/* Recent Scores */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <CardTitle>Recent Scores</CardTitle>
          <Link href="/dashboard/scores" className="text-sm text-emerald-600 hover:text-emerald-500 font-medium">
            View all →
          </Link>
        </div>
        {scores && scores.length > 0 ? (
          <div className="space-y-3">
            {scores.map(score => (
              <div key={score.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                    <span className="text-sm font-bold text-emerald-700">{score.score}</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {score.score} points (Stableford)
                    </p>
                    <p className="text-xs text-slate-500">{formatDate(score.played_date)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Target className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm text-slate-500">No scores entered yet</p>
            <Link href="/dashboard/scores" className="text-sm text-emerald-600 font-medium hover:underline">
              Enter your first score →
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}
