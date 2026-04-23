'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Heart, Gift, Target, Trophy, ArrowRight, Star, Users, Sparkles } from 'lucide-react';

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: 'easeOut' as const },
  }),
};

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-emerald-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24 sm:py-32 lg:py-40">
            <div className="text-center max-w-4xl mx-auto">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-4 py-1.5 text-sm font-medium text-emerald-700 mb-6">
                  <Sparkles className="h-3.5 w-3.5" />
                  Monthly prize draws are live
                </span>
              </motion.div>

              <motion.h1
                className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-slate-900 mb-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
              >
                Play Golf.{' '}
                <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
                  Win Prizes.
                </span>{' '}
                <br className="hidden sm:block" />
                Support Charity.
              </motion.h1>

              <motion.p
                className="text-lg sm:text-xl text-slate-600 mb-10 max-w-2xl mx-auto text-balance"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                Enter your golf scores, get matched in monthly prize draws, and make a real
                difference for charities you care about. It&apos;s golf with purpose.
              </motion.p>

              <motion.div
                className="flex flex-col sm:flex-row gap-4 justify-center"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
              >
                <Link href="/signup">
                  <Button size="lg" className="text-base px-8">
                    Start Your Journey
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/how-it-works">
                  <Button variant="outline" size="lg" className="text-base px-8">
                    How It Works
                  </Button>
                </Link>
              </motion.div>

              {/* Stats */}
              <motion.div
                className="mt-16 grid grid-cols-3 gap-8 max-w-lg mx-auto"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.5 }}
              >
                {[
                  { label: 'Active Players', value: '2,400+' },
                  { label: 'Prizes Awarded', value: '£85K+' },
                  { label: 'Charity Raised', value: '£32K+' },
                ].map((stat) => (
                  <div key={stat.label} className="text-center">
                    <div className="text-2xl sm:text-3xl font-bold text-slate-900">{stat.value}</div>
                    <div className="text-sm text-slate-500 mt-1">{stat.label}</div>
                  </div>
                ))}
              </motion.div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-24 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4">
                Three Simple Steps
              </h2>
              <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                Subscribe, enter your scores, and let the draws do the rest.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  icon: Target,
                  title: 'Enter Your Scores',
                  description: 'Log your last 5 Stableford golf scores. They become your draw numbers.',
                  gradient: 'from-emerald-500 to-teal-500',
                  bg: 'bg-emerald-50',
                },
                {
                  icon: Gift,
                  title: 'Monthly Prize Draws',
                  description: 'Match 3, 4, or all 5 numbers to win from the prize pool. Jackpot rolls over!',
                  gradient: 'from-blue-500 to-indigo-500',
                  bg: 'bg-blue-50',
                },
                {
                  icon: Heart,
                  title: 'Support Charity',
                  description: 'A portion of your subscription goes directly to your chosen charity.',
                  gradient: 'from-rose-500 to-pink-500',
                  bg: 'bg-rose-50',
                },
              ].map((step, i) => (
                <motion.div
                  key={step.title}
                  custom={i}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  variants={fadeUp}
                >
                  <Card hover className="text-center h-full">
                    <div className={`mx-auto w-14 h-14 rounded-2xl ${step.bg} flex items-center justify-center mb-5`}>
                      <step.icon className={`h-7 w-7 bg-gradient-to-r ${step.gradient} bg-clip-text`} style={{ color: step.gradient.includes('emerald') ? '#059669' : step.gradient.includes('blue') ? '#2563eb' : '#e11d48' }} />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">{step.title}</h3>
                    <p className="text-sm text-slate-500">{step.description}</p>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Prize Pool Section */}
        <section className="py-24 bg-gradient-to-br from-slate-900 to-slate-800 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">Prize Pool Breakdown</h2>
              <p className="text-lg text-slate-400 max-w-2xl mx-auto">
                Every subscription fuels the monthly prize pool. Here&apos;s how winnings are distributed.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              {[
                { match: '5-Number Match', share: '40%', highlight: true, tag: 'Jackpot — rolls over!' },
                { match: '4-Number Match', share: '35%', highlight: false, tag: 'Split among winners' },
                { match: '3-Number Match', share: '25%', highlight: false, tag: 'Split among winners' },
              ].map((tier, i) => (
                <motion.div
                  key={tier.match}
                  custom={i}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  variants={fadeUp}
                  className={`rounded-2xl p-8 text-center ${
                    tier.highlight
                      ? 'bg-gradient-to-br from-amber-500 to-orange-500 shadow-lg shadow-amber-500/25'
                      : 'bg-slate-800 border border-slate-700'
                  }`}
                >
                  <Trophy className={`mx-auto h-8 w-8 mb-4 ${tier.highlight ? 'text-white' : 'text-amber-400'}`} />
                  <div className="text-4xl font-bold mb-2">{tier.share}</div>
                  <div className={`text-lg font-semibold mb-1 ${tier.highlight ? 'text-white' : 'text-slate-200'}`}>
                    {tier.match}
                  </div>
                  <div className={`text-sm ${tier.highlight ? 'text-amber-100' : 'text-slate-400'}`}>
                    {tier.tag}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Charity Section */}
        <section className="py-24 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div>
                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6 }}
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-4 py-1.5 text-sm font-medium text-rose-700 mb-4">
                    <Heart className="h-3.5 w-3.5" />
                    Charity Impact
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4">
                    Every Swing Makes a Difference
                  </h2>
                  <p className="text-lg text-slate-600 mb-6">
                    Choose a charity you care about. At least 10% of your subscription goes
                    directly to them — and you can give more if you wish.
                  </p>
                  <ul className="space-y-3 mb-8">
                    {[
                      'Choose from our verified charity directory',
                      'Minimum 10% of subscription contributed',
                      'Track your giving impact in your dashboard',
                      'Make independent donations anytime',
                    ].map(item => (
                      <li key={item} className="flex items-start gap-3 text-sm text-slate-600">
                        <Star className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Link href="/charities">
                    <Button variant="outline">
                      Explore Charities
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </motion.div>
              </div>
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="relative"
              >
                <div className="aspect-square rounded-3xl bg-gradient-to-br from-rose-100 via-pink-50 to-amber-100 flex items-center justify-center">
                  <Heart className="h-32 w-32 text-rose-400" />
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24 bg-gradient-to-r from-emerald-600 to-teal-600">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                Ready to Play for a Purpose?
              </h2>
              <p className="text-lg text-emerald-100 mb-8">
                Join thousands of golfers winning prizes and supporting charity every month.
              </p>
              <Link href="/signup">
                <Button
                  size="lg"
                  className="bg-white text-emerald-700 hover:bg-emerald-50 shadow-lg shadow-emerald-800/25 text-base px-10"
                >
                  Subscribe Now — From £9.99/mo
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <p className="mt-4 text-sm text-emerald-200 flex items-center justify-center gap-2">
                <Users className="h-4 w-4" />
                2,400+ golfers already on board
              </p>
            </motion.div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
