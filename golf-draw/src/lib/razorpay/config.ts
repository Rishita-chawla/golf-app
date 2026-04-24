import Razorpay from 'razorpay';

let _razorpay: Razorpay | null = null;

export function getRazorpay() {
  if (!_razorpay) {
    _razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });
  }
  return _razorpay;
}

// Keep for backward compat — lazy getter
export const razorpay = new Proxy({} as Razorpay, {
  get(_, prop) {
    return (getRazorpay() as any)[prop];
  },
});

export const PLANS = {
  monthly: {
    planId: process.env.RAZORPAY_MONTHLY_PLAN_ID!,
    name: 'Monthly',
    price: 999, // £9.99 or ₹999
    interval: 'monthly' as const,
  },
  yearly: {
    planId: process.env.RAZORPAY_YEARLY_PLAN_ID!,
    name: 'Yearly',
    price: 9990, // £99.90 or ₹9990 (save ~17%)
    interval: 'yearly' as const,
  },
} as const;

export const PRIZE_POOL_PERCENTAGE = 50; // 50% of subscription goes to prize pool
export const PRIZE_DISTRIBUTION = {
  5: { share: 40, rollover: true },
  4: { share: 35, rollover: false },
  3: { share: 25, rollover: false },
} as const;
