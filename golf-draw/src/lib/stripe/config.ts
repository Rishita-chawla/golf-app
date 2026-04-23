import Stripe from 'stripe';

let _stripe: Stripe | null = null;

export function getStripe() {
  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: '2026-03-25.dahlia',
      typescript: true,
    });
  }
  return _stripe;
}

// Keep for backward compat — lazy getter
export const stripe = new Proxy({} as Stripe, {
  get(_, prop) {
    return (getStripe() as any)[prop];
  },
});

export const PLANS = {
  monthly: {
    priceId: process.env.STRIPE_MONTHLY_PRICE_ID!,
    name: 'Monthly',
    price: 999, // £9.99
    interval: 'month' as const,
  },
  yearly: {
    priceId: process.env.STRIPE_YEARLY_PRICE_ID!,
    name: 'Yearly',
    price: 9990, // £99.90 (save ~17%)
    interval: 'year' as const,
  },
} as const;

export const PRIZE_POOL_PERCENTAGE = 50; // 50% of subscription goes to prize pool
export const PRIZE_DISTRIBUTION = {
  5: { share: 40, rollover: true },
  4: { share: 35, rollover: false },
  3: { share: 25, rollover: false },
} as const;
