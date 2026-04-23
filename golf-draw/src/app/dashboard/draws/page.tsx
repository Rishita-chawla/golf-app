export const dynamic = 'force-dynamic';

import { createServerSupabaseClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Card, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDate, formatCurrency } from '@/lib/utils';
import { Gift, Calendar, Hash, Trophy } from 'lucide-react';

export default async function DrawsPage() {
  const supabase = createServerSupabaseClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Get published draws
  const { data: draws } = await supabase
    .from('draws')
    .select('*')
    .eq('status', 'published')
    .order('draw_month', { ascending: false })
    .limit(12);

  // Get user's entries
  const { data: entries } = await supabase
    .from('draw_entries')
    .select('*, draw:draws(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  // Get user's current scores
  const { data: scores } = await supabase
    .from('golf_scores')
    .select('score')
    .eq('user_id', user.id)
    .order('played_date', { ascending: false })
    .limit(5);

  const userScores = scores?.map(s => s.score) ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Monthly Draws</h1>
        <p className="text-slate-500 mt-1">
          View past draw results and your participation history.
        </p>
      </div>

      {/* Current Numbers */}
      <Card className="bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-200">
        <CardTitle className="mb-4">Your Current Numbers</CardTitle>
        {userScores.length === 5 ? (
          <div className="flex gap-3">
            {userScores.map((score, i) => (
              <div
                key={i}
                className="w-14 h-14 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/25"
              >
                <span className="text-xl font-bold text-white">{score}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-600">
            Enter {5 - userScores.length} more score{5 - userScores.length !== 1 ? 's' : ''} to participate in draws.
          </p>
        )}
      </Card>

      {/* Draw History */}
      <Card>
        <CardTitle className="mb-4">Draw Results</CardTitle>
        {draws && draws.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {draws.map(draw => {
              const entry = entries?.find(e => e.draw_id === draw.id);
              return (
                <div key={draw.id} className="py-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        <span className="font-medium text-slate-900">
                          {new Date(draw.draw_month).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
                        </span>
                      </div>
                      {/* Winning numbers */}
                      <div className="flex gap-2 mt-2">
                        {draw.winning_numbers.map((num: number, i: number) => (
                          <div
                            key={i}
                            className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                              entry && entry.scores.includes(num)
                                ? 'bg-amber-500 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {num}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="text-right">
                      {entry ? (
                        <>
                          <Badge variant={entry.is_winner ? 'success' : 'default'}>
                            {entry.match_count} match{entry.match_count !== 1 ? 'es' : ''}
                          </Badge>
                          {entry.is_winner && (
                            <p className="text-sm text-emerald-600 font-medium mt-1">
                              <Trophy className="h-3.5 w-3.5 inline mr-1" />Winner!
                            </p>
                          )}
                        </>
                      ) : (
                        <Badge variant="default">Not entered</Badge>
                      )}
                      <p className="text-xs text-slate-400 mt-1">
                        Pool: {formatCurrency(draw.total_prize_pool_cents)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <Gift className="h-16 w-16 text-slate-200 mx-auto mb-4" />
            <p className="text-slate-500">No draws published yet</p>
            <p className="text-sm text-slate-400 mt-1">
              Draws happen monthly. Make sure your scores are entered!
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
