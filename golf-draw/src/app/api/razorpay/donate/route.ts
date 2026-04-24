import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server';
import { getRazorpay } from '@/lib/razorpay/config';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  const body = await request.json();
  const { amount, charityId, donorName, donorEmail, isAnonymous } = body;

  if (!amount || amount < 100) { // Minimum 100 paise (₹1 or £0.01)
    return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
  }

  try {
    const serviceClient = createServiceRoleClient();
    let customerId: string | null = null;

    // Get or create customer if user is logged in
    if (user) {
      const { data: profile } = await serviceClient
        .from('profiles')
        .select('razorpay_customer_id, email, full_name')
        .eq('id', user.id)
        .single();

      let storedCustomerId = profile?.razorpay_customer_id;

      if (!storedCustomerId) {
        const razorpay = getRazorpay();
        const customer = await razorpay.customers.create({
          email: profile?.email || user.email,
          name: profile?.full_name || 'User',
        });
        storedCustomerId = customer.id;

        await serviceClient
          .from('profiles')
          .update({ razorpay_customer_id: storedCustomerId })
          .eq('id', user.id);
      }

      customerId = storedCustomerId;
    }

    const razorpay = getRazorpay();

    // Create payment order for one-time donation
    const order = await razorpay.orders.create({
      amount: amount, // Amount in paise
      currency: 'GBP', // or INR
      receipt: `donation_${Date.now()}`,
      customer_id: customerId || undefined,
      notes: {
        type: 'donation',
        user_id: user?.id || null,
        charity_id: charityId,
        donor_name: donorName,
        donor_email: donorEmail,
        is_anonymous: isAnonymous ? 'true' : 'false',
      },
    });

    return NextResponse.json({
      orderId: order.id,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      amount,
      currency: 'GBP',
    });
  } catch (error: any) {
    console.error('Failed to create donation order:', error);
    return NextResponse.json({ error: 'Failed to process donation' }, { status: 500 });
  }
}
