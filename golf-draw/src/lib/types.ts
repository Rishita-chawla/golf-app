export type UserRole = 'subscriber' | 'admin';
export type SubscriptionStatus = 'active' | 'canceled' | 'past_due' | 'incomplete' | 'trialing' | 'lapsed';
export type SubscriptionPlan = 'monthly' | 'yearly';
export type DrawStatus = 'pending' | 'simulated' | 'published';
export type DrawLogicType = 'random' | 'algorithmic';
export type WinnerStatus = 'pending_verification' | 'verified' | 'rejected' | 'paid';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  stripe_customer_id: string | null;
  razorpay_customer_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  stripe_subscription_id: string | null;
  stripe_price_id: string | null;
  razorpay_subscription_id: string | null;
  razorpay_plan_id: string | null;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  charity_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface GolfScore {
  id: string;
  user_id: string;
  score: number;
  played_date: string;
  created_at: string;
  updated_at: string;
}

export interface Charity {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  short_description: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  website_url: string | null;
  is_featured: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CharityEvent {
  id: string;
  charity_id: string;
  title: string;
  description: string | null;
  event_date: string | null;
  location: string | null;
  image_url: string | null;
  created_at: string;
}

export interface UserCharity {
  id: string;
  user_id: string;
  charity_id: string;
  selected_at: string;
  charity?: Charity;
}

export interface Draw {
  id: string;
  draw_month: string;
  draw_logic: DrawLogicType;
  winning_numbers: number[];
  status: DrawStatus;
  total_prize_pool_cents: number;
  jackpot_rollover_cents: number;
  simulated_at: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DrawEntry {
  id: string;
  draw_id: string;
  user_id: string;
  scores: number[];
  match_count: number;
  is_winner: boolean;
  created_at: string;
}

export interface DrawResult {
  id: string;
  draw_id: string;
  match_type: 3 | 4 | 5;
  pool_share_percentage: number;
  pool_amount_cents: number;
  winner_count: number;
  per_winner_amount_cents: number;
  rolled_over: boolean;
  created_at: string;
}

export interface Winner {
  id: string;
  draw_id: string;
  draw_entry_id: string;
  user_id: string;
  match_count: 3 | 4 | 5;
  prize_amount_cents: number;
  currency: string;
  status: WinnerStatus;
  proof_image_url: string | null;
  admin_notes: string | null;
  verified_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  profile?: Profile;
  draw?: Draw;
}

export interface CharityContribution {
  id: string;
  user_id: string;
  charity_id: string;
  amount_cents: number;
  currency: string;
  stripe_payment_id: string | null;
  period_start: string | null;
  period_end: string | null;
  created_at: string;
}

export interface Donation {
  id: string;
  user_id: string | null;
  charity_id: string;
  amount_cents: number;
  currency: string;
  stripe_payment_intent_id: string | null;
  donor_name: string | null;
  donor_email: string | null;
  is_anonymous: boolean;
  created_at: string;
}
