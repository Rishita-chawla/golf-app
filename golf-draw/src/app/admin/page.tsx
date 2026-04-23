import { createServerSupabaseClient } from '@/lib/supabase/server';
import { Card, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils';
import { Users, Trophy, Heart, DollarSign, TrendingUp, Gift } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  const supabase = createServerSupabaseClient();

  const [usersRes, subsRes, drawsRes, charitiesRes, winnersRes, contributionsRes] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('subscriptions').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('draws').select('total_prize_pool_cents').eq('status', 'published'),
    supabase.from('charities').select('id', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('winners').select('prize_amount_cents'),
    supabase.from('charity_contributions').select('amount_cents'),
  ]);

  const totalUsers = usersRes.count ?? 0;
  const activeSubscribers = subsRes.count ?? 0;
  const totalPrizePool = drawsRes.data?.reduce((sum, d) => sum + d.total_prize_pool_cents, 0) ?? 0;
  const totalCharities = charitiesRes.count ?? 0;
  const totalPrizesPaid = winnersRes.data?.reduce((sum, w) => sum + w.prize_amount_cents, 0) ?? 0;
  const totalCharityContributions = contributionsRes.data?.reduce((sum, c) => sum + c.amount_cents, 0) ?? 0;

  const stats = [
    { label: 'Total Users', value: totalUsers.toLocaleString(), icon: Users, color: 'blue' },
    { label: 'Active Subscribers', value: activeSubscribers.toLocaleString(), icon: TrendingUp, color: 'emerald' },
    { label: 'Total Prize Pool', value: formatCurrency(totalPrizePool), icon: DollarSign, color: 'amber' },
    { label: 'Prizes Paid Out', value: formatCurrency(totalPrizesPaid), icon: Trophy, color: 'purple' },
    { label: 'Charity Contributions', value: formatCurrency(totalCharityContributions), icon: Heart, color: 'rose' },
    { label: 'Active Charities', value: totalCharities.toLocaleString(), icon: Gift, color: 'teal' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
        <p className="text-slate-500 mt-1">Platform overview and key metrics.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stats.map(stat => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-xl bg-${stat.color}-50 flex items-center justify-center`}>
                  <Icon className={`h-6 w-6 text-${stat.color}-600`} />
                </div>
                <div>
                  <p className="text-sm text-slate-500">{stat.label}</p>
                  <p className="text-2xl font-bold text-slate-900 mt-0.5">{stat.value}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
