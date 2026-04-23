import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase/server';
import { stripe } from '@/lib/stripe/config';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const body = await request.json();
  const charityId = body?.charityId as string | undefined;
  const amountPounds = Number(body?.amount);
  const donorName = (body?.donorName as string | undefined)?.trim();
  const donorEmail = (body?.donorEmail as string | undefined)?.trim();
  const isAnonymous = Boolean(body?.isAnonymous);

  if (!charityId || !Number.isFinite(amountPounds) || amountPounds <= 0) {
    return NextResponse.json({ error: 'Invalid donation payload' }, { status: 400 });
  }

  const amountCents = Math.round(amountPounds * 100);
  if (amountCents < 100) {
    return NextResponse.json({ error: 'Minimum donation is £1' }, { status: 400 });
  }

  const serviceClient = createServiceRoleClient();
  const { data: charity } = await serviceClient
    .from('charities')
    .select('id, name, is_active')
    .eq('id', charityId)
    .maybeSingle();
  if (!charity || !charity.is_active) {
    return NextResponse.json({ error: 'Charity not found' }, { status: 404 });
  }

  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: 'gbp',
          product_data: {
            name: `Donation to ${charity.name}`,
          },
          unit_amount: amountCents,
        },
        quantity: 1,
      },
    ],
    customer_email: donorEmail || user?.email || undefined,
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/donate?success=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/donate?canceled=true`,
    metadata: {
      donation: 'true',
      charity_id: charityId,
      user_id: user?.id || '',
      donor_name: donorName || '',
      donor_email: donorEmail || user?.email || '',
      is_anonymous: isAnonymous ? 'true' : 'false',
      amount_cents: String(amountCents),
    },
  });

  return NextResponse.json({ url: session.url });
}
