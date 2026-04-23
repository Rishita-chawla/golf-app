import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { drawConfigSchema } from '@/lib/validations';

// POST /api/admin/draws — Create a new draw
export async function POST(request: Request) {
  const supabase = createServerSupabaseClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Verify admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
  if (profile?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await request.json();
  const parsed = drawConfigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const serviceClient = createServiceRoleClient();

  // Calculate prize pool from ledger
  const { data: ledger } = await serviceClient
    .from('prize_pool_ledger')
    .select('id, amount_cents, entry_type')
    .is('draw_id', null);

  const totalPool = ledger?.reduce((sum, entry) => {
    if (entry.entry_type === 'contribution' || entry.entry_type === 'rollover_in') {
      return sum + entry.amount_cents;
    }
    return sum - entry.amount_cents;
  }, 0) ?? 0;

  // Check for previous jackpot rollover
  const { data: lastDraw } = await serviceClient
    .from('draws')
    .select('jackpot_rollover_cents')
    .eq('status', 'published')
    .order('draw_month', { ascending: false })
    .limit(1)
    .single();

  const rollover = lastDraw?.jackpot_rollover_cents ?? 0;

  const { data: draw, error } = await serviceClient
    .from('draws')
    .insert({
      draw_month: parsed.data.draw_month,
      draw_logic: parsed.data.draw_logic,
      total_prize_pool_cents: totalPool + rollover,
      jackpot_rollover_cents: rollover,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Mark unassigned ledger entries as consumed by this draw so they are not
  // counted again in future draw pool calculations.
  if (ledger && ledger.length > 0) {
    await serviceClient
      .from('prize_pool_ledger')
      .update({ draw_id: draw.id })
      .in('id', ledger.map(entry => entry.id));
  }

  return NextResponse.json(draw);
}

// GET /api/admin/draws — List all draws
export async function GET() {
  const supabase = createServerSupabaseClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
  if (profile?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { data: draws } = await supabase
    .from('draws')
    .select('*')
    .order('draw_month', { ascending: false });

  return NextResponse.json(draws);
}
