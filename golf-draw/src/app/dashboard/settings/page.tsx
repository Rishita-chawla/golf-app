'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';
import { Settings, User, CreditCard, Bell } from 'lucide-react';
import type { Profile, Subscription } from '@/lib/types';

export default function SettingsPage() {
  const supabase = createClient();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [fullName, setFullName] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const [profileRes, subRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('subscriptions').select('*').eq('user_id', user.id).eq('status', 'active').single(),
    ]);

    setProfile(profileRes.data as any);
    setSubscription(subRes.data as any);
    setFullName(profileRes.data?.full_name || '');
  };

  const updateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('profiles')
      .update({ full_name: fullName })
      .eq('id', user.id);

    setSaving(false);
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  const cancelSubscription = async () => {
    if (!confirm('Are you sure you want to cancel your subscription?')) return;

    const response = await fetch('/api/stripe/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    if (response.ok) fetchData();
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-slate-500 mt-1">Manage your account and subscription.</p>
      </div>

      {/* Profile */}
      <Card>
        <div className="flex items-center gap-3 mb-6">
          <User className="h-5 w-5 text-slate-400" />
          <CardTitle>Profile</CardTitle>
        </div>
        <form onSubmit={updateProfile} className="space-y-4">
          <Input
            id="email"
            label="Email"
            type="email"
            value={profile?.email || ''}
            disabled
          />
          <Input
            id="fullName"
            label="Full Name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <div className="flex items-center gap-3">
            <Button type="submit" loading={saving}>Save Changes</Button>
            {success && <span className="text-sm text-emerald-600">Saved!</span>}
          </div>
        </form>
      </Card>

      {/* Subscription */}
      <Card>
        <div className="flex items-center gap-3 mb-6">
          <CreditCard className="h-5 w-5 text-slate-400" />
          <CardTitle>Subscription</CardTitle>
        </div>
        {subscription ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 capitalize">{subscription.plan} Plan</p>
                <p className="text-sm text-slate-500">
                  {subscription.cancel_at_period_end
                    ? `Cancels on ${formatDate(subscription.current_period_end!)}`
                    : `Renews on ${formatDate(subscription.current_period_end!)}`}
                </p>
              </div>
              <Badge variant="success">{subscription.status}</Badge>
            </div>
            {!subscription.cancel_at_period_end && (
              <Button variant="danger" size="sm" onClick={cancelSubscription}>
                Cancel Subscription
              </Button>
            )}
          </div>
        ) : (
          <div>
            <p className="text-sm text-slate-500 mb-4">No active subscription.</p>
            <Button onClick={() => window.location.href = '/subscribe'}>
              Subscribe Now
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
