export const dynamic = 'force-dynamic';

import { createServerSupabaseClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Heart, ExternalLink, Star } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import type { Charity } from '@/lib/types';

export default async function CharitiesPage() {
  const supabase = createServerSupabaseClient();

  const { data: charities } = await supabase
    .from('charities')
    .select('*')
    .eq('is_active', true)
    .order('is_featured', { ascending: false })
    .order('name');

  const featured = charities?.filter(c => c.is_featured) ?? [];
  const regular = charities?.filter(c => !c.is_featured) ?? [];

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-gradient-to-b from-white to-slate-50">
        {/* Hero */}
        <section className="py-20 text-center">
          <div className="mx-auto max-w-3xl px-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-4 py-1.5 text-sm font-medium text-rose-700 mb-4">
              <Heart className="h-3.5 w-3.5" />
              Making a Difference
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-4">
              Our Charity Partners
            </h1>
            <p className="text-lg text-slate-600">
              Every subscription supports a cause. Browse our verified charities and find the one
              closest to your heart.
            </p>
          </div>
        </section>

        {/* Featured */}
        {featured.length > 0 && (
          <section className="py-8">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                <Star className="h-6 w-6 text-amber-500 fill-amber-500" />
                Featured Charities
              </h2>
              <div className="grid md:grid-cols-2 gap-8">
                {featured.map(charity => (
                  <CharityCard key={charity.id} charity={charity as Charity} featured />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* All Charities */}
        <section className="py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">All Charities</h2>
            {regular.length > 0 ? (
              <div className="grid md:grid-cols-3 gap-6">
                {regular.map(charity => (
                  <CharityCard key={charity.id} charity={charity as Charity} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500">
                <Heart className="h-16 w-16 text-slate-200 mx-auto mb-4" />
                <p>Charities coming soon. Check back shortly.</p>
              </div>
            )}
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 bg-rose-50">
          <div className="mx-auto max-w-3xl px-4 text-center">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Want to Play for a Cause?</h2>
            <p className="text-slate-600 mb-6">
              Subscribe today and start supporting your chosen charity with every round.
            </p>
            <Link href="/signup">
              <Button size="lg">Get Started</Button>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function CharityCard({ charity, featured }: { charity: Charity; featured?: boolean }) {
  return (
    <Card hover className={`flex flex-col ${featured ? 'border-amber-200 bg-amber-50/30' : ''}`}>
      {charity.cover_image_url && (
        <div className="h-48 rounded-xl bg-slate-100 mb-4 overflow-hidden">
          <img
            src={charity.cover_image_url}
            alt={charity.name}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="flex items-start gap-3 mb-3">
        {charity.logo_url ? (
          <img src={charity.logo_url} alt="" className="w-12 h-12 rounded-lg object-cover" />
        ) : (
          <div className="w-12 h-12 rounded-lg bg-rose-100 flex items-center justify-center shrink-0">
            <Heart className="h-6 w-6 text-rose-500" />
          </div>
        )}
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{charity.name}</h3>
          {featured && <Badge variant="warning" className="mt-1">Featured</Badge>}
        </div>
      </div>
      <p className="text-sm text-slate-600 flex-1 mb-4">
        {charity.description || charity.short_description}
      </p>
      <div className="mt-auto flex items-center justify-between gap-3">
        <Link href={`/charities/${charity.slug}`} className="text-sm font-medium text-emerald-600 hover:underline">
          View profile
        </Link>
        {charity.website_url && (
          <a
            href={charity.website_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm text-emerald-600 hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Website
          </a>
        )}
      </div>
    </Card>
  );
}
