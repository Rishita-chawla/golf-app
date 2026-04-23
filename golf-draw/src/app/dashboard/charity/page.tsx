'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Heart, Search, ExternalLink, Check } from 'lucide-react';
import type { Charity, UserCharity } from '@/lib/types';

export default function CharityPage() {
  const supabase = createClient();
  const [charities, setCharities] = useState<Charity[]>([]);
  const [userCharity, setUserCharity] = useState<UserCharity | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selecting, setSelecting] = useState<string | null>(null);
  const [charityPercentage, setCharityPercentage] = useState(10);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const [charitiesRes, userCharityRes, subRes] = await Promise.all([
      supabase.from('charities').select('*').eq('is_active', true).order('name'),
      supabase.from('user_charities').select('*, charity:charities(*)').eq('user_id', user.id).maybeSingle(),
      supabase.from('subscriptions').select('charity_percentage').eq('user_id', user.id).eq('status', 'active').maybeSingle(),
    ]);

    setCharities(charitiesRes.data || []);
    setUserCharity(userCharityRes.data as any);
    if (subRes.data) setCharityPercentage(subRes.data.charity_percentage);
    setLoading(false);
  };

  const selectCharity = async (charityId: string) => {
    setSelecting(charityId);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSelecting(null);
      return;
    }

    // Upsert user charity selection
    if (userCharity) {
      await supabase
        .from('user_charities')
        .update({ charity_id: charityId, selected_at: new Date().toISOString() })
        .eq('user_id', user.id);
    } else {
      await supabase
        .from('user_charities')
        .insert({ user_id: user.id, charity_id: charityId });
    }

    setSelecting(null);
    fetchData();
  };

  const updatePercentage = async (pct: number) => {
    if (pct < 10 || pct > 100) return;
    setCharityPercentage(pct);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('subscriptions')
      .update({ charity_percentage: pct })
      .eq('user_id', user.id)
      .eq('status', 'active');
  };

  const filtered = charities.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.short_description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Charity</h1>
        <p className="text-slate-500 mt-1">
          Choose a charity and decide how much of your subscription goes to them.
        </p>
      </div>

      {/* Current Selection */}
      {userCharity && (
        <Card className="bg-gradient-to-r from-rose-50 to-pink-50 border-rose-200">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center shrink-0">
                <Heart className="h-6 w-6 text-rose-600" />
              </div>
              <div>
                <p className="text-sm text-rose-600 font-medium">Currently Supporting</p>
                <p className="text-lg font-bold text-slate-900">{(userCharity as any).charity?.name}</p>
                <p className="text-sm text-slate-500 mt-1">
                  {(userCharity as any).charity?.short_description}
                </p>
              </div>
            </div>
            <Badge variant="success">Active</Badge>
          </div>

          {/* Percentage Slider */}
          <div className="mt-6 pt-4 border-t border-rose-200">
            <label className="text-sm font-medium text-slate-700">
              Contribution: {charityPercentage}% of subscription
            </label>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={charityPercentage}
              onChange={(e) => updatePercentage(parseInt(e.target.value))}
              className="w-full mt-2 accent-rose-600"
            />
            <div className="flex justify-between text-xs text-slate-400 mt-1">
              <span>10% (minimum)</span>
              <span>100%</span>
            </div>
          </div>
        </Card>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search charities..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {/* Charity Grid */}
      {loading ? (
        <div className="py-12 text-center text-slate-500">Loading charities...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(charity => {
            const isSelected = userCharity?.charity_id === charity.id;
            return (
              <Card key={charity.id} hover className="flex flex-col">
                {charity.cover_image_url && (
                  <div className="h-40 rounded-xl bg-slate-100 mb-4 overflow-hidden">
                    <img
                      src={charity.cover_image_url}
                      alt={charity.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="flex items-start gap-3 mb-3">
                  {charity.logo_url ? (
                    <img src={charity.logo_url} alt="" className="w-10 h-10 rounded-lg object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-rose-100 flex items-center justify-center">
                      <Heart className="h-5 w-5 text-rose-500" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900 truncate">{charity.name}</h3>
                    {charity.is_featured && <Badge variant="warning" className="mt-1">Featured</Badge>}
                  </div>
                </div>
                <p className="text-sm text-slate-500 flex-1 mb-4">
                  {charity.short_description || charity.description?.slice(0, 150)}
                </p>
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    variant={isSelected ? 'secondary' : 'primary'}
                    size="sm"
                    disabled={isSelected || selecting === charity.id}
                    loading={selecting === charity.id}
                    onClick={() => selectCharity(charity.id)}
                  >
                    {isSelected ? (
                      <><Check className="h-4 w-4 mr-1" /> Selected</>
                    ) : (
                      'Select'
                    )}
                  </Button>
                  {charity.website_url && (
                    <a href={charity.website_url} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" size="sm">
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </a>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="text-center py-12">
          <Heart className="h-16 w-16 text-slate-200 mx-auto mb-4" />
          <p className="text-slate-500">No charities found matching &quot;{search}&quot;</p>
        </div>
      )}
    </div>
  );
}
