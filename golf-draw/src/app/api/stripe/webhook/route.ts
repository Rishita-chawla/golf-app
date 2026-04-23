import { stripe } from '@/lib/stripe/config';
import { createServiceRoleClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import Stripe from 'stripe';

export async function POST(request: Request) {
  const body = await request.text();
  const sig = headers().get('stripe-signature')!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const supabase = createServiceRoleClient();

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode === 'payment' && session.metadata?.donation === 'true') {
        const amountCents = Number(session.metadata.amount_cents || session.amount_total || 0);
        const userId = session.metadata.user_id && session.metadata.user_id.length > 0
          ? session.metadata.user_id
          : null;
        await supabase.from('donations').insert({
          user_id: userId,
          charity_id: session.metadata.charity_id,
          amount_cents: amountCents,
          currency: 'GBP',
          stripe_payment_intent_id: (session.payment_intent as string) || null,
          donor_name: session.metadata.donor_name || null,
          donor_email: session.metadata.donor_email || null,
          is_anonymous: session.metadata.is_anonymous === 'true',
        });
        break;
      }

      const subscription = await stripe.subscriptions.retrieve(session.subscription as string) as any;
      const userId = subscription.metadata.supabase_user_id;
      const plan = subscription.metadata.plan as 'monthly' | 'yearly';

      if (userId) {
        await supabase.from('subscriptions').upsert({
          user_id: userId,
          stripe_subscription_id: subscription.id,
          stripe_price_id: subscription.items.data[0].price.id,
          plan,
          status: 'active',
          current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
          current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
        }, { onConflict: 'stripe_subscription_id' });
      }
      break;
    }

    case 'customer.subscription.updated': {
      const subscription = event.data.object as any;
      const userId = subscription.metadata.supabase_user_id;

      if (userId) {
        const status = subscription.status === 'active' ? 'active'
          : subscription.status === 'past_due' ? 'past_due'
          : subscription.status === 'canceled' ? 'canceled'
          : 'incomplete';

        await supabase
          .from('subscriptions')
          .update({
            status,
            cancel_at_period_end: subscription.cancel_at_period_end,
            current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
          })
          .eq('stripe_subscription_id', subscription.id);
      }
      break;
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;

      await supabase
        .from('subscriptions')
        .update({ status: 'canceled' })
        .eq('stripe_subscription_id', subscription.id);
      break;
    }

    case 'invoice.payment_succeeded': {
      const invoice = event.data.object as any;
      const subscriptionId = invoice.subscription as string;

      if (subscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const userId = subscription.metadata.supabase_user_id;

        if (userId) {
          // Record charity contribution
          const { data: userCharity } = await supabase
            .from('user_charities')
            .select('charity_id')
            .eq('user_id', userId)
            .single();

          const { data: sub } = await supabase
            .from('subscriptions')
            .select('charity_percentage')
            .eq('user_id', userId)
            .eq('status', 'active')
            .single();

          if (userCharity && sub && invoice.amount_paid) {
            const charityAmount = Math.floor(
              (invoice.amount_paid * sub.charity_percentage) / 100
            );

            await supabase.from('charity_contributions').insert({
              user_id: userId,
              charity_id: userCharity.charity_id,
              amount_cents: charityAmount,
              stripe_payment_id: invoice.payment_intent as string,
              period_start: new Date(invoice.period_start * 1000).toISOString().split('T')[0],
              period_end: new Date(invoice.period_end * 1000).toISOString().split('T')[0],
            });
          }

          // Add to prize pool ledger
          const prizeAmount = Math.floor(invoice.amount_paid * 0.5); // 50% to pool
          await supabase.from('prize_pool_ledger').insert({
            entry_type: 'contribution',
            amount_cents: prizeAmount,
            description: `Subscription payment from user ${userId}`,
          });
        }
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
