'use client';

import { useState, useEffect } from 'react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Sparkles } from 'lucide-react';

const plans = [
  {
    id: 'monthly',
    name: 'Monthly',
    price: '£9.99',
    interval: '/month',
    description: 'Perfect for trying out',
    features: [
      'Enter 5 golf scores',
      'Monthly prize draw entry',
      'Choose your charity',
      'Full dashboard access',
      'Winner verification',
    ],
    popular: false,
  },
  {
    id: 'yearly',
    name: 'Yearly',
    price: '£99.90',
    interval: '/year',
    description: 'Save 17% — best value',
    features: [
      'Everything in Monthly',
      '2 months free',
      'Priority support',
      'Full dashboard access',
      'Winner verification',
    ],
    popular: true,
  },
];

export default function SubscribePage() {
  const [loading, setLoading] = useState<string | null>(null);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);

  // Load Razorpay script on mount
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => setRazorpayLoaded(true);
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  const handleSubscribe = async (planId: string) => {
    if (!razorpayLoaded) {
      alert('Payment system is loading. Please try again.');
      return;
    }

    setLoading(planId);

    const planId_ = planId === 'monthly'
      ? process.env.NEXT_PUBLIC_RAZORPAY_MONTHLY_PLAN_ID
      : process.env.NEXT_PUBLIC_RAZORPAY_YEARLY_PLAN_ID;

    const response = await fetch('/api/razorpay/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ planId: planId_, plan: planId }),
    });

    const data = await response.json();

    if (!data.subscriptionId || !data.keyId) {
      setLoading(null);
      alert(data.error || 'Failed to initiate subscription');
      return;
    }

    // Open Razorpay checkout
    const options: any = {
      key: data.keyId,
      subscription_id: data.subscriptionId,
      name: 'Golf Draw',
      description: `${planId === 'monthly' ? 'Monthly' : 'Yearly'} Subscription`,
      callback_url: `${window.location.origin}/api/razorpay/callback`,
      theme: {
        color: '#059669',
      },
    };

    const razorpay = (window as any).Razorpay;
    const checkout = new razorpay(options);

    checkout.on('payment.failed', () => {
      setLoading(null);
    });

    checkout.open();
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-gradient-to-b from-white to-slate-50 py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-slate-900 mb-4">Choose Your Plan</h1>
            <p className="text-lg text-slate-600">
              Start playing for prizes and supporting charity today.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
            {plans.map(plan => (
              <Card
                key={plan.id}
                className={`relative ${
                  plan.popular
                    ? 'border-emerald-500 border-2 shadow-lg shadow-emerald-500/10'
                    : ''
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-emerald-600 text-white px-3 py-1">
                      <Sparkles className="h-3 w-3 mr-1" />
                      Most Popular
                    </Badge>
                  </div>
                )}
                <div className="text-center mb-6">
                  <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
                  <p className="text-sm text-slate-500">{plan.description}</p>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-slate-900">{plan.price}</span>
                    <span className="text-slate-500">{plan.interval}</span>
                  </div>
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map(feature => (
                    <li key={feature} className="flex items-center gap-2 text-sm text-slate-600">
                      <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  className="w-full"
                  variant={plan.popular ? 'primary' : 'outline'}
                  loading={loading === plan.id}
                  onClick={() => handleSubscribe(plan.id)}
                >
                  Subscribe to {plan.name}
                </Button>
              </Card>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
