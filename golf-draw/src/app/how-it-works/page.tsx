import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { UserPlus, Target, Gift, Heart, Trophy, ArrowRight, Check } from 'lucide-react';

const steps = [
  {
    num: '01',
    icon: UserPlus,
    title: 'Subscribe',
    description: 'Choose a monthly (£9.99) or yearly (£99.90) plan. A portion of your subscription goes to the prize pool and your chosen charity.',
    details: [
      '50% goes to monthly prize pool',
      'Min 10% goes to your chosen charity',
      'The rest supports platform operations',
    ],
  },
  {
    num: '02',
    icon: Target,
    title: 'Enter Your Scores',
    description: 'Log your latest 5 Stableford golf scores (1–45 points each). These become your draw numbers for the month.',
    details: [
      'Only 5 latest scores are kept',
      'One score per date',
      'New scores replace the oldest automatically',
    ],
  },
  {
    num: '03',
    icon: Gift,
    title: 'Monthly Draw',
    description: 'Each month, 5 winning numbers are drawn. The more of your scores that match, the bigger your prize!',
    details: [
      '5-match: 40% of prize pool (Jackpot)',
      '4-match: 35% of prize pool',
      '3-match: 25% of prize pool',
    ],
  },
  {
    num: '04',
    icon: Heart,
    title: 'Support Charity',
    description: 'Choose a charity when you sign up. Your contribution goes directly to them every billing cycle.',
    details: [
      'Browse verified charity directory',
      'Minimum 10% contribution',
      'Optional independent donations',
    ],
  },
  {
    num: '05',
    icon: Trophy,
    title: 'Win & Verify',
    description: 'If you match 3 or more numbers, you win! Upload proof of your scores and get paid once verified.',
    details: [
      'Upload screenshot proof',
      'Admin verifies your submission',
      'Payout processed after approval',
      'Jackpot rolls over if no 5-match winner',
    ],
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-white">
        {/* Hero */}
        <section className="py-20 bg-gradient-to-br from-slate-50 to-emerald-50 text-center">
          <div className="mx-auto max-w-3xl px-4">
            <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-4">
              How GolfDraw Works
            </h1>
            <p className="text-lg text-slate-600">
              Five simple steps to play golf for prizes and make a difference for charity.
            </p>
          </div>
        </section>

        {/* Steps */}
        <section className="py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="space-y-16">
              {steps.map((step, i) => {
                const Icon = step.icon;
                return (
                  <div key={step.num} className="flex gap-8">
                    {/* Number & Line */}
                    <div className="flex flex-col items-center">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/25">
                        <Icon className="h-6 w-6 text-white" />
                      </div>
                      {i < steps.length - 1 && (
                        <div className="w-px flex-1 bg-gradient-to-b from-emerald-300 to-transparent mt-4" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 pb-8">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-sm font-mono text-emerald-600">{step.num}</span>
                        <h3 className="text-xl font-bold text-slate-900">{step.title}</h3>
                      </div>
                      <p className="text-slate-600 mb-4">{step.description}</p>
                      <ul className="space-y-2">
                        {step.details.map(detail => (
                          <li key={detail} className="flex items-start gap-2 text-sm text-slate-500">
                            <Check className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                            {detail}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 bg-gradient-to-r from-emerald-600 to-teal-600">
          <div className="mx-auto max-w-3xl px-4 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">Ready to Start?</h2>
            <p className="text-emerald-100 mb-8">
              Join thousands of golfers playing for prizes and supporting charities.
            </p>
            <Link href="/signup">
              <Button
                size="lg"
                className="bg-white text-emerald-700 hover:bg-emerald-50"
              >
                Create Your Account
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
