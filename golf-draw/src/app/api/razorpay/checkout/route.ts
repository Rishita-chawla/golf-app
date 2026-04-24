import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server';
import { getRazorpay, PLANS } from '@/lib/razorpay/config';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const supabase = createServerSupabaseClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { planId, plan } = await request.json() as { planId?: string; plan?: 'monthly' | 'yearly' };
  if (!planId || !plan) {
    return NextResponse.json({ error: 'Missing planId or plan' }, { status: 400 });
  }
  if (plan !== 'monthly' && plan !== 'yearly') {
    return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
  }

  const expectedPlanId = PLANS[plan].planId;
  if (planId !== expectedPlanId) {
    return NextResponse.json({ error: 'Invalid plan ID for selected plan' }, { status: 400 });
  }

  const serviceClient = createServiceRoleClient();
  const razorpay = getRazorpay();

  // Get or create Razorpay customer
  const { data: profile } = await serviceClient
    .from('profiles')
    .select('razorpay_customer_id, email, full_name')
    .eq('id', user.id)
    .single();

  let customerId = profile?.razorpay_customer_id;

  if (!customerId) {
    try {
      const customer = await razorpay.customers.create({
        email: profile?.email || user.email,
        name: profile?.full_name || 'User',
      });
      customerId = customer.id;

      await serviceClient
        .from('profiles')
        .update({ razorpay_customer_id: customerId })
        .eq('id', user.id);
    } catch (error: any) {
      console.error('Failed to create Razorpay customer:', error);
      return NextResponse.json({ error: 'Failed to create customer' }, { status: 500 });
    }
  }

  // Create Razorpay subscription
  try {
    const subscription = await razorpay.subscriptions.create({
      plan_id: planId,
      customer_notify: 1,
      quantity: 1,
      total_count: 0, // Infinite
      addons: [],
      notes: {
        supabase_user_id: user.id,
        plan,
      },
    });

    return NextResponse.json({
      subscriptionId: subscription.id,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      customerId,
    });
  } catch (error: any) {
    console.error('Failed to create Razorpay subscription:', error);
    return NextResponse.json({ error: 'Failed to create subscription' }, { status: 500 });
  }
}
