import { getRazorpay } from '@/lib/razorpay/config';
import { createServiceRoleClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import crypto from 'crypto';

export async function POST(request: Request) {
  const body = await request.text();
  const signature = headers().get('x-razorpay-signature')!;

  // Verify webhook signature
  try {
    const hash = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!)
      .update(body)
      .digest('hex');

    if (hash !== signature) {
      console.error('Webhook signature verification failed');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }
  } catch (err: any) {
    console.error('Webhook signature verification error:', err.message);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const event = JSON.parse(body);
  const supabase = createServiceRoleClient();

  try {
    switch (event.event) {
      case 'subscription.authenticated': {
        const subscription = event.payload.subscription.entity;
        const userId = subscription.notes?.supabase_user_id;
        const plan = subscription.notes?.plan as 'monthly' | 'yearly';

        if (userId) {
          await supabase.from('subscriptions').upsert({
            user_id: userId,
            razorpay_subscription_id: subscription.id,
            razorpay_plan_id: subscription.plan_id,
            plan,
            status: 'active',
            current_period_start: new Date(subscription.start_at * 1000).toISOString(),
            current_period_end: new Date(subscription.end_at * 1000).toISOString(),
          }, { onConflict: 'razorpay_subscription_id' });
        }
        break;
      }

      case 'subscription.activated': {
        const subscription = event.payload.subscription.entity;
        const userId = subscription.notes?.supabase_user_id;
        const plan = subscription.notes?.plan as 'monthly' | 'yearly';

        if (userId) {
          await supabase.from('subscriptions').upsert({
            user_id: userId,
            razorpay_subscription_id: subscription.id,
            razorpay_plan_id: subscription.plan_id,
            plan,
            status: 'active',
            current_period_start: new Date(subscription.start_at * 1000).toISOString(),
            current_period_end: new Date(subscription.end_at * 1000).toISOString(),
          }, { onConflict: 'razorpay_subscription_id' });
        }
        break;
      }

      case 'subscription.charged': {
        const subscription = event.payload.subscription.entity;
        const invoice = event.payload.invoice?.entity;
        const userId = subscription.notes?.supabase_user_id;

        if (userId && invoice) {
          const amountCents = invoice.amount;

          // Get subscription details to fetch charity info
          const { data: sub } = await supabase
            .from('subscriptions')
            .select('charity_percentage, id')
            .eq('razorpay_subscription_id', subscription.id)
            .single();

          if (sub) {
            const charityPercentage = sub.charity_percentage || 10;

            // Get user's charity
            const { data: userCharity } = await supabase
              .from('user_charities')
              .select('charity_id')
              .eq('user_id', userId)
              .single();

            if (userCharity) {
              const charityAmount = Math.floor(amountCents * charityPercentage / 100);

              // Record charity contribution
              await supabase.from('charity_contributions').insert({
                user_id: userId,
                charity_id: userCharity.charity_id,
                subscription_id: sub.id,
                amount_cents: charityAmount,
                currency: 'GBP', // or INR based on subscription
                contribution_date: new Date().toISOString(),
              });
            }

            // Add 50% of invoice to prize pool (PRIZE_POOL_PERCENTAGE)
            const prizeAmount = Math.floor(amountCents * 50 / 100);
            await supabase.from('prize_pool_ledger').insert({
              subscription_id: sub.id,
              amount_cents: prizeAmount,
              entry_type: 'subscription_revenue',
              notes: `Razorpay subscription charge - Invoice ${invoice.id}`,
              created_at: new Date().toISOString(),
            });
          }
        }
        break;
      }

      case 'subscription.halted':
      case 'subscription.cancelled': {
        const subscription = event.payload.subscription.entity;

        await supabase
          .from('subscriptions')
          .update({ status: 'canceled' })
          .eq('razorpay_subscription_id', subscription.id);
        break;
      }

      case 'subscription.paused': {
        const subscription = event.payload.subscription.entity;

        await supabase
          .from('subscriptions')
          .update({ status: 'lapsed' })
          .eq('razorpay_subscription_id', subscription.id);
        break;
      }

      case 'payment.failed': {
        const payment = event.payload.payment.entity;
        const subscriptionId = payment.description; // Contains subscription ID

        if (subscriptionId) {
          await supabase
            .from('subscriptions')
            .update({ status: 'past_due' })
            .eq('razorpay_subscription_id', subscriptionId);
        }
        break;
      }

      default:
        console.log(`Unhandled webhook event: ${event.event}`);
    }

    return NextResponse.json({ status: 'ok' });
  } catch (error: any) {
    console.error('Webhook processing error:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
