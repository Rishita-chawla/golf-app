import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getRazorpay } from '@/lib/razorpay/config';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const supabase = createServerSupabaseClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Get user's active subscription
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('razorpay_subscription_id, id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (!subscription || !subscription.razorpay_subscription_id) {
      return NextResponse.json({ error: 'No active subscription found' }, { status: 404 });
    }

    const razorpay = getRazorpay();

    // Cancel subscription in Razorpay
    await razorpay.subscriptions.cancel(subscription.razorpay_subscription_id, {
      cancel_at_cycle_end: 1, // Cancel at the end of current cycle (graceful cancellation)
    });

    // Update subscription status in database
    await supabase
      .from('subscriptions')
      .update({ status: 'canceled' })
      .eq('id', subscription.id);

    return NextResponse.json({ message: 'Subscription canceled successfully' });
  } catch (error: any) {
    console.error('Failed to cancel subscription:', error);
    return NextResponse.json({ error: error.message || 'Failed to cancel subscription' }, { status: 500 });
  }
}
