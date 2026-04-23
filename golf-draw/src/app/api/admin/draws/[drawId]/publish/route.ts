import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server';
import { sendDrawResultsNotification, sendWinnerNotification } from '@/lib/email';
import { formatCurrency } from '@/lib/utils';
import { NextResponse } from 'next/server';

// POST /api/admin/draws/[drawId]/publish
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

  if (!draw || draw.status !== 'simulated') {
    return NextResponse.json(
      { error: 'Draw must be simulated before publishing' },
      { status: 400 }
    );
  }

  // Get winning entries
  const { data: winningEntries } = await serviceClient
    .from('draw_entries')
    .select('*')
    .eq('draw_id', drawId)
    .eq('is_winner', true);

  // Get draw results for prize amounts
  const { data: drawResults } = await serviceClient
    .from('draw_results')
    .select('*')
    .eq('draw_id', drawId);

  // Create winner records
  if (winningEntries && winningEntries.length > 0) {
    const winners = winningEntries.map(entry => {
      const result = drawResults?.find(r => r.match_type === entry.match_count);
      return {
        draw_id: drawId,
        draw_entry_id: entry.id,
        user_id: entry.user_id,
        match_count: entry.match_count,
        prize_amount_cents: result?.per_winner_amount_cents || 0,
        status: 'pending_verification',
      };
    });

    await serviceClient.from('winners').insert(winners);
  }

  // Record prize pool payouts in ledger
  const totalPaidOut = drawResults?.reduce((sum, r) => {
    // Only count amounts that are actually paid to winners.
    return sum + (r.per_winner_amount_cents * r.winner_count);
  }, 0) ?? 0;

  if (totalPaidOut > 0) {
    await serviceClient.from('prize_pool_ledger').insert({
      draw_id: drawId,
      entry_type: 'payout',
      amount_cents: totalPaidOut,
      description: `Draw payout for ${draw.draw_month}`,
    });
  }

  // Handle jackpot rollover
  if (draw.jackpot_rollover_cents > 0) {
    await serviceClient.from('prize_pool_ledger').insert({
      draw_id: drawId,
      entry_type: 'rollover_out',
      amount_cents: draw.jackpot_rollover_cents,
      description: `Jackpot rollover from ${draw.draw_month}`,
    });
  }

  // Publish draw
  await serviceClient
    .from('draws')
    .update({
      status: 'published',
      published_at: new Date().toISOString(),
    })
    .eq('id', drawId);

  // Email notifications (best effort; should never block publishing).
  try {
    const { data: participants } = await serviceClient
      .from('draw_entries')
      .select('user_id, profile:profiles(email, full_name)')
      .eq('draw_id', drawId);

    if (participants && participants.length > 0) {
      const monthLabel = new Date(draw.draw_month).toLocaleDateString('en-GB', {
        month: 'long',
        year: 'numeric',
      });

      const winnerByUser = new Map(
        (winningEntries || []).map((entry) => [entry.user_id, entry])
      );

      for (const participant of participants as any[]) {
        const email = participant.profile?.email as string | undefined;
        if (!email) continue;
        const name = participant.profile?.full_name || 'there';

        await sendDrawResultsNotification(email, name, monthLabel);
        await serviceClient.from('email_logs').insert({
          user_id: participant.user_id,
          email_type: 'draw_results',
          recipient_email: email,
          subject: `${monthLabel} Draw Results Are In`,
          status: 'sent',
        });

        const winnerEntry = winnerByUser.get(participant.user_id);
        if (winnerEntry) {
          const result = drawResults?.find((r) => r.match_type === winnerEntry.match_count);
          const amount = formatCurrency(result?.per_winner_amount_cents || 0);
          await sendWinnerNotification(email, name, winnerEntry.match_count, amount);
          await serviceClient.from('email_logs').insert({
            user_id: participant.user_id,
            email_type: 'winner_notification',
            recipient_email: email,
            subject: `Congratulations! You matched ${winnerEntry.match_count} numbers`,
            status: 'sent',
          });
        }
      }
    }
  } catch (error) {
    console.error('Draw notification emails failed:', error);
  }

  return NextResponse.json({
    success: true,
    winners_count: winningEntries?.length ?? 0,
    total_paid_out: totalPaidOut,
  });
}
