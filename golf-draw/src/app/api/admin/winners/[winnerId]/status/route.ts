import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server';
import { sendPaymentConfirmation } from '@/lib/email';
import { formatCurrency } from '@/lib/utils';
import { NextResponse } from 'next/server';

const ALLOWED = new Set(['pending_verification', 'verified', 'rejected', 'paid']);

export async function POST(
  request: Request,
  { params }: { params: { winnerId: string } }
) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { status } = await request.json();
  if (!ALLOWED.has(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const serviceClient = createServiceRoleClient();
  const updates: Record<string, string> = { status };
  if (status === 'verified') updates.verified_at = new Date().toISOString();
  if (status === 'paid') updates.paid_at = new Date().toISOString();

  const { data: winner, error } = await serviceClient
    .from('winners')
    .update(updates)
    .eq('id', params.winnerId)
    .select('id, user_id, prize_amount_cents, profile:profiles(email, full_name)')
    .single();

  if (error || !winner) {
    return NextResponse.json({ error: error?.message || 'Winner not found' }, { status: 400 });
  }

  if (status === 'paid') {
    try {
      const email = (winner as any).profile?.email as string | undefined;
      if (email) {
        const name = (winner as any).profile?.full_name || 'there';
        await sendPaymentConfirmation(email, name, formatCurrency(winner.prize_amount_cents));
        await serviceClient.from('email_logs').insert({
          user_id: winner.user_id,
          email_type: 'payment_confirmation',
          recipient_email: email,
          subject: 'Your prize payment has been processed',
          status: 'sent',
        });
      }
    } catch (mailErr) {
      console.error('Payment confirmation email failed:', mailErr);
    }
  }

  return NextResponse.json({ success: true });
}
