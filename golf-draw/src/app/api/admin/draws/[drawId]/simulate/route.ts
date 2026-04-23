import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { PRIZE_DISTRIBUTION } from '@/lib/stripe/config';

// POST /api/admin/draws/[drawId]/simulate
export async function POST(
  _request: Request,
  { params }: { params: { drawId: string } }
) {
  const supabase = createServerSupabaseClient();
  const drawId = params.drawId;

  // Verify admin
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
  if (profile?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const serviceClient = createServiceRoleClient();

  // Get draw
  const { data: draw } = await serviceClient
    .from('draws')
    .select('*')
    .eq('id', drawId)
    .single();

  if (!draw || draw.status === 'published') {
    return NextResponse.json({ error: 'Draw not found or already published' }, { status: 400 });
  }

  // Get all active subscribers with 5 scores
  const { data: activeUsers } = await serviceClient
    .from('subscriptions')
    .select('user_id')
    .eq('status', 'active');

  if (!activeUsers || activeUsers.length === 0) {
    return NextResponse.json({ error: 'No active subscribers' }, { status: 400 });
  }

  const userIds = activeUsers.map(u => u.user_id);

  // Get scores for all active users
  const { data: allScores } = await serviceClient
    .from('golf_scores')
    .select('user_id, score')
    .in('user_id', userIds)
    .order('played_date', { ascending: false });

  // Group scores by user, keep only 5 most recent
  const userScoresMap = new Map<string, number[]>();
  allScores?.forEach(s => {
    const current = userScoresMap.get(s.user_id) || [];
    if (current.length < 5) {
      current.push(s.score);
      userScoresMap.set(s.user_id, current);
    }
  });

  // Filter users with exactly 5 scores
  const eligibleUsers = Array.from(userScoresMap.entries())
    .filter(([_, scores]) => scores.length === 5);

  if (eligibleUsers.length === 0) {
    return NextResponse.json({ error: 'No eligible users with 5 scores' }, { status: 400 });
  }

  // Generate winning numbers based on draw logic
  let winningNumbers: number[];
  if (draw.draw_logic === 'algorithmic') {
    winningNumbers = generateAlgorithmicNumbers(eligibleUsers.map(([_, scores]) => scores));
  } else {
    winningNumbers = generateRandomNumbers();
  }

  // Clear existing entries for this draw (re-simulation)
  await serviceClient.from('draw_entries').delete().eq('draw_id', drawId);
  await serviceClient.from('draw_results').delete().eq('draw_id', drawId);
  await serviceClient.from('winners').delete().eq('draw_id', drawId);

  // Create entries and determine matches
  const entries = eligibleUsers.map(([userId, scores]) => {
    const matchCount = countMatches(scores, winningNumbers);
    return {
      draw_id: drawId,
      user_id: userId,
      scores,
      match_count: matchCount,
      is_winner: matchCount >= 3,
    };
  });

  await serviceClient.from('draw_entries').insert(entries);

  // Calculate prize distribution
  const totalPool = draw.total_prize_pool_cents;
  const results: any[] = [];

  for (const matchType of [5, 4, 3] as const) {
    const config = PRIZE_DISTRIBUTION[matchType];
    const poolAmount = Math.floor(totalPool * config.share / 100);
    const matchWinners = entries.filter(e => e.match_count === matchType);
    const winnerCount = matchWinners.length;
    const perWinner = winnerCount > 0 ? Math.floor(poolAmount / winnerCount) : 0;
    const rolledOver = matchType === 5 && winnerCount === 0;

    results.push({
      draw_id: drawId,
      match_type: matchType,
      pool_share_percentage: config.share,
      pool_amount_cents: poolAmount,
      winner_count: winnerCount,
      per_winner_amount_cents: perWinner,
      rolled_over: rolledOver,
    });
  }

  await serviceClient.from('draw_results').insert(results);

  // Calculate jackpot rollover
  const fiveMatchResult = results.find(r => r.match_type === 5);
  const newRollover = fiveMatchResult?.rolled_over ? fiveMatchResult.pool_amount_cents : 0;

  // Update draw
  await serviceClient
    .from('draws')
    .update({
      winning_numbers: winningNumbers,
      status: 'simulated',
      simulated_at: new Date().toISOString(),
      jackpot_rollover_cents: newRollover,
    })
    .eq('id', drawId);

  return NextResponse.json({
    winning_numbers: winningNumbers,
    results,
    eligible_users: eligibleUsers.length,
    total_winners: entries.filter(e => e.is_winner).length,
  });
}

function generateRandomNumbers(): number[] {
  const numbers = new Set<number>();
  while (numbers.size < 5) {
    numbers.add(Math.floor(Math.random() * 45) + 1);
  }
  return Array.from(numbers).sort((a, b) => a - b);
}

function generateAlgorithmicNumbers(allUserScores: number[][]): number[] {
  // Frequency-based: pick numbers weighted by how common they are
  const frequency = new Map<number, number>();
  allUserScores.flat().forEach(score => {
    frequency.set(score, (frequency.get(score) || 0) + 1);
  });

  // Create weighted pool — less frequent scores have higher chance
  const maxFreq = Math.max(...Array.from(frequency.values()));
  const weightedPool: number[] = [];
  frequency.forEach((freq, score) => {
    const weight = maxFreq - freq + 1;
    for (let i = 0; i < weight; i++) {
      weightedPool.push(score);
    }
  });

  // Pick 5 unique numbers from weighted pool
  const picked = new Set<number>();
  while (picked.size < 5 && weightedPool.length > 0) {
    const idx = Math.floor(Math.random() * weightedPool.length);
    picked.add(weightedPool[idx]);
  }

  // Fill remaining if needed
  while (picked.size < 5) {
    picked.add(Math.floor(Math.random() * 45) + 1);
  }

  return Array.from(picked).sort((a, b) => a - b);
}

function countMatches(userScores: number[], winningNumbers: number[]): number {
  // Scores can repeat; match logic should count unique number overlaps only.
  const userUnique = new Set(userScores);
  const winSet = new Set(winningNumbers);
  return Array.from(userUnique).filter(score => winSet.has(score)).length;
}
