# GolfDraw — Golf SaaS Platform

A subscription-driven web application combining **golf performance tracking**, **charity fundraising**, and a **monthly draw-based reward engine**. Users submit golf scores, subscribe monthly, and compete in prize draws — with a portion of every subscription going to a charity of their choice.

Note: The subscription flow is currently partially implemented.
It works after user account creation, but the full payment lifecycle (including webhook reliability and subscription syncing) is still being refined.
The system is designed to be scalable and production-ready with further improvements to the payment layer.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Authentication & Authorization](#authentication--authorization)
- [Core Features](#core-features)
- [API Routes](#api-routes)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)
- [Scalability Considerations](#scalability-considerations)
- [Contributing](#contributing)

---

## Overview

| Aspect | Detail |
|--------|--------|
| **Business Model** | Monthly (£9.99) or Yearly (£99.90) subscription |
| **Prize Pool** | 50% of subscription revenue funds monthly draws |
| **Charity** | 10–100% of remaining subscription goes to user-chosen charity |
| **Draw Mechanics** | Users submit 5 golf scores → matched against 5 winning numbers → 3/4/5 match tiers |
| **User Roles** | Subscriber (default), Admin |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 14 (App Router, TypeScript) |
| **Styling** | Tailwind CSS, Framer Motion (animations) |
| **Database** | Supabase (PostgreSQL) with Row Level Security |
| **Auth** | Supabase Auth (email-based, JWT) |
| **Payments** | Razorpay (Orders, Payment Verification, Webhooks - partially implemented) |
| **Email** | Resend (transactional emails) |
| **Icons** | Lucide React |
| **Validation** | Zod (runtime schema validation) |
| **Deployment** | Vercel (optimized for Next.js) |

---

## Project Structure

```
src/
├── app/                          # Next.js App Router pages & API routes
│   ├── page.tsx                  # Landing page (public)
│   ├── login/                    # Login page
│   ├── signup/                   # Signup page
│   ├── subscribe/                # Plan selection + Stripe checkout
│   ├── charities/                # Public charity directory
│   ├── how-it-works/             # 5-step guide
│   ├── auth/callback/            # Supabase OAuth callback
│   ├── dashboard/                # User dashboard (protected)
│   │   ├── page.tsx              # Overview — stats & recent scores
│   │   ├── scores/               # CRUD golf scores (max 5 rolling)
│   │   ├── charity/              # Select charity, set contribution %
│   │   ├── draws/                # View draw history & results
│   │   ├── winnings/             # Prize claims & proof upload
│   │   └── settings/             # Profile & subscription management
│   ├── admin/                    # Admin dashboard (protected, role-gated)
│   │   ├── page.tsx              # Admin overview — platform metrics
│   │   ├── users/                # User management
│   │   ├── draws/                # Create, simulate, publish draws
│   │   ├── charities/            # CRUD charities
│   │   ├── winners/              # Approve, reject, pay winners
│   │   ├── reports/              # Revenue & draw analytics
│   │   └── settings/             # Platform configuration
│   └── api/
│       ├── razorpay/
│       │   ├── checkout/         # POST — create Razorapay Checkout Session
│       │   ├── webhook/          # POST — handle Razorapay events
│       │   └── cancel/           # POST — cancel subscription
│       └── admin/
│           └── draws/            # CRUD draws + simulate + publish
├── components/
│   ├── ui/                       # Reusable UI primitives
│   │   ├── button.tsx            # Variants: primary/secondary/outline/ghost/danger
│   │   ├── input.tsx             # With label & error display
│   │   ├── card.tsx              # Card, CardHeader, CardTitle, etc.
│   │   ├── badge.tsx             # Status badges
│   │   └── select.tsx            # Dropdown select
│   └── layout/
│       ├── navbar.tsx            # Responsive nav with auth state
│       ├── footer.tsx            # 4-column footer
│       ├── dashboard-sidebar.tsx # User sidebar (6 nav items)
│       └── admin-sidebar.tsx     # Admin sidebar (7 nav items, dark theme)
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Browser-side Supabase client
│   │   ├── server.ts             # Server-side + service role client
│   │   └── middleware.ts         # Auth middleware (route protection)
│   ├── Razorapay/
│   │   └── config.ts             # Razorapay instance, plan config, prize distribution
│   ├── types.ts                  # TypeScript interfaces for all entities
│   ├── utils.ts                  # cn(), formatCurrency(), formatDate()
│   ├── validations.ts            # Zod schemas (scores, auth, charities, draws)
│   └── email.ts                  # Resend email templates
├── middleware.ts                 # Next.js middleware entry point
supabase/
└── migrations/
    └── 00001_initial_schema.sql  # Full database schema, RLS, triggers
```

---

## Database Schema

**14 tables** managed via Supabase (PostgreSQL):

| Table | Purpose |
|-------|---------|
| `profiles` | Extends `auth.users` — name, role, Razorapay customer ID |
| `subscriptions` | Razorapay subscription state, plan, charity percentage |
| `golf_scores` | User scores (1–45), max 5 per user (rolling), unique per date |
| `charities` | Charity directory (name, slug, logo, featured flag) |
| `charity_events` | Events tied to charities |
| `user_charities` | User's currently selected charity (one active per user) |
| `charity_contributions` | Tracked per billing cycle |
| `donations` | Independent one-off donations |
| `draws` | Monthly draws with winning numbers, status, prize pool |
| `draw_entries` | Snapshot of user's 5 scores at draw time + match count |
| `draw_results` | Prize breakdown per tier (3/4/5 matches) |
| `winners` | Winner records with verification workflow |
| `prize_pool_ledger` | Audit trail: contributions, payouts, rollovers |
| `email_logs` | Email notification history |

**Key constraints:**
- Scores: 1–45 range, one per user per date, max 5 rolling
- Charity percentage: 10–100%
- Match types: 3, 4, or 5 matches only
- Winner status flow: `pending_verification → verified → paid` (or `rejected`)

**Triggers:**
- `on_auth_user_created` — auto-creates profile row on signup
- `update_*_updated_at` — auto-maintains `updated_at` timestamps
- `enforce_max_5_scores` — deletes oldest score when a 6th is inserted

---

## Authentication & Authorization

| Layer | Mechanism |
|-------|-----------|
| **Auth Provider** | Supabase Auth (email + password, JWT tokens) |
| **Session** | Cookie-based via `@supabase/ssr` |
| **Route Protection** | Next.js middleware — `/dashboard/*` requires auth, `/admin/*` requires `role = 'admin'` |
| **Data Protection** | Row Level Security (RLS) on every table |
| **Admin Check** | `public.is_admin()` — SECURITY DEFINER function to avoid RLS recursion |
| **Service Role** | Used in API routes for admin operations (bypasses RLS) |

---

## Core Features

### Subscriber Flow
1. **Sign up** → email confirmation → profile auto-created via trigger
2. **Subscribe** → Razorapay Checkout → webhook creates subscription record
3. **Enter scores** → up to 5 golf scores (1–45), rolling window
4. **Choose charity** → pick from directory, set contribution % (10–100%)
5. **Monthly draw** → admin creates draw → scores matched against winning numbers
6. **Win prizes** → 3/4/5 match tiers → upload proof → admin verifies → payment

### Admin Flow
1. **Dashboard** → platform-wide metrics (users, revenue, prize pool)
2. **Manage draws** → create → simulate (random or frequency-weighted algorithm) → publish
3. **Manage charities** → CRUD with slug generation, featured/active toggles
4. **Verify winners** → review proof images → approve/reject/mark paid
5. **Reports** → revenue breakdown, draw statistics, winner analytics

### Prize Distribution
| Tier | Pool Share | Behaviour |
|------|-----------|-----------|
| 5 matches (Jackpot) | 40% | Rolls over if unclaimed |
| 4 matches | 35% | Split among winners |
| 3 matches | 25% | Split among winners |

---

## API Routes

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/Razorapay/checkout` | POST | Create Razorapay Checkout Session |
| `/api/Razorapay/webhook` | POST | Handle Razorapay lifecycle events |
| `/api/Razorapay/cancel` | POST | Cancel subscription (at period end) |
| `/api/admin/draws` | GET/POST | List / create draws |
| `/api/admin/draws/[drawId]/simulate` | POST | Run draw simulation |
| `/api/admin/draws/[drawId]/publish` | POST | Publish draw & create winner records |

---

## Getting Started

### Prerequisites
- Node.js 18+
- npm
- A [Supabase](https://supabase.com) project
- A [Razorapay](https://razorpay.com) account (test mode is fine)
- (Optional) A [Resend](https://resend.com) account for emails

### Installation

```bash
# Clone the repo
git clone <repo-url>
cd golf-sass-app

# Install dependencies
npm install

# Copy environment template
cp .env.local.example .env.local
# → Fill in your Supabase, Stripe, and Resend credentials
```

### Database Setup

1. Go to your Supabase project → **SQL Editor**
2. Paste the contents of `supabase/migrations/00001_initial_schema.sql`
3. Click **Run**

This creates all 14 tables, indexes, RLS policies, triggers, functions, and storage buckets.

### Razorpay Setup

1. In Stripe Dashboard → **Products**, create two prices:
   - Monthly: £9.99/month recurring
   - Yearly: £99.90/year recurring
2. Copy Price IDs into `.env.local`
3. In **Developers → Webhooks**, add endpoint: `https://your-domain/api/razorpay/webhook`
   - Events to listen for: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_succeeded`
4. Copy the webhook signing secret into `.env.local`

### Run

```bash
npm run dev        # Development server → http://localhost:3000
npm run build      # Production build
npm start          # Start production server
npm run lint       # Run ESLint
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anonymous/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase service role key (server-only) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Yes | Stripe publishable key |
| `RAZORPAY_SECRET_KEY` | Yes | Razorpay secret key (server-only) |
| `RAZORPAY_WEBHOOK_SECRET` | Yes | Razorpay webhook signing secret |
| `RAZORPAY_MONTHLY_PRICE_ID` | Yes | Razorpay Price ID for monthly plan |
| `RAZORPAY_YEARLY_PRICE_ID` | Yes | Razorpay Price ID for yearly plan |
| `NEXT_PUBLIC_APP_URL` | Yes | App base URL |
| `RESEND_API_KEY` | No | Resend API key for emails |
| `EMAIL_FROM` | No | Sender address for transactional emails |

> **Security:** Never commit `.env.local`. It's in `.gitignore`. The `SUPABASE_SERVICE_ROLE_KEY` and `STRIPE_SECRET_KEY` bypass security controls — keep them server-side only.

---

## Deployment

Optimized for **Vercel**:

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

- Set all environment variables in Vercel Dashboard → Settings → Environment Variables
- The `vercel.json` is pre-configured with the `lhr1` (London) region
- Razorpay webhook URL must point to your production domain: `https://yourdomain.com/api/razorpay/webhook`

---

## Scalability Considerations

### Current Architecture (0–10K users)
- **Serverless**: Next.js on Vercel scales automatically with request volume
- **Database**: Supabase free/pro tier handles thousands of concurrent connections via PgBouncer
- **Payments**: Stripe handles all billing complexity — no payment state management needed

### Growth Path (10K–100K+ users)

| Concern | Current | Scale Strategy |
|---------|---------|----------------|
| **Database** | Supabase shared | Upgrade to dedicated Supabase instance; add read replicas |
| **Draw Simulation** | Single API call, in-memory | Move to background job (Vercel Cron / Inngest / Trigger.dev) |
| **Prize Pool Calc** | Per-request ledger sum | Add materialized view or cached aggregation table |
| **Email** | Resend per-event | Batch with queue (BullMQ / SQS) for draw result notifications |
| **CDN/Assets** | Vercel Edge | Already globally distributed; add Supabase CDN for storage |
| **Search** | Client-side filter | Add `pg_trgm` index or Supabase full-text search for charities |
| **Rate Limiting** | None | Add Vercel WAF or Upstash Redis rate limiter |
| **Monitoring** | Console logs | Add Sentry (errors) + Vercel Analytics (performance) |

### Database Optimization
- All foreign keys are indexed
- Composite indexes on frequent query patterns (`user_id + played_date`, `draw_id + user_id`)
- Partial index on `is_winner = true` for fast winner lookups
- RLS uses a `SECURITY DEFINER` function to avoid N+1 admin checks

### Security
- **RLS on every table** — users can only access their own data
- **Service role** used only in server-side API routes for admin operations
- **Stripe webhooks** verified via signature before processing
- **Zod validation** on all user inputs (scores, auth, charity config)
- **CSRF protection** via SameSite cookies (Supabase SSR)

---

## Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **Server Components for data pages** | No client-side JS for read-only pages — faster loads |
| **Client Components for forms** | Interactive state (forms, modals) stays client-side |
| **`force-dynamic` on server pages** | Prevents build-time failures when env vars aren't available |
| **Lazy Stripe client** | Proxy-based lazy init avoids errors when `RAZORPAY_SECRET_KEY` is missing at import |
| **Score snapshot in draw entries** | Preserves historical scores at draw time even if user later edits them |
| **Prize pool ledger** | Full audit trail of money in/out — critical for financial transparency |
| **Jackpot rollover** | 5-match tier rolls over to next month if unclaimed — incentivizes retention |

---

## Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Make changes and ensure `npm run build` passes
4. Submit a pull request

Please follow the existing code patterns:
- Server Components for data fetching, Client Components for interactivity
- Zod for all input validation
- Supabase RLS for data access control
- Tailwind utility classes for styling

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
