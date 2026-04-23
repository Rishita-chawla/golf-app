export const dynamic = 'force-dynamic';

import { createServerSupabaseClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, ExternalLink, MapPin } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CharityEvent } from '@/lib/types';

export default async function CharityProfilePage({ params }: { params: { slug: string } }) {
  const supabase = createServerSupabaseClient();

  const { data: charity } = await supabase
    .from('charities')
    .select('*')
    .eq('slug', params.slug)
    .eq('is_active', true)
    .maybeSingle();

  if (!charity) notFound();

  const { data: events } = await supabase
    .from('charity_events')
    .select('*')
    .eq('charity_id', charity.id)
    .order('event_date', { ascending: true });

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-gradient-to-b from-white to-slate-50">
        <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
          <Link href="/charities" className="text-sm font-medium text-emerald-600 hover:underline">
            ← Back to charities
          </Link>

          <div className="mt-6 grid gap-8 lg:grid-cols-[2fr,1fr]">
            <Card>
              {charity.cover_image_url && (
                <div className="mb-6 h-64 overflow-hidden rounded-xl bg-slate-100">
                  <img src={charity.cover_image_url} alt={charity.name} className="h-full w-full object-cover" />
                </div>
              )}
              <div className="flex items-start gap-4">
                {charity.logo_url && (
                  <img src={charity.logo_url} alt="" className="h-14 w-14 rounded-lg object-cover" />
                )}
                <div>
                  <h1 className="text-3xl font-bold text-slate-900">{charity.name}</h1>
                  {charity.is_featured && <Badge variant="warning" className="mt-2">Featured</Badge>}
                </div>
              </div>
              <p className="mt-6 text-slate-700">{charity.description || charity.short_description || 'No description available.'}</p>
            </Card>

            <Card className="h-fit">
              <h2 className="text-lg font-semibold text-slate-900">Support this charity</h2>
              <p className="mt-2 text-sm text-slate-600">
                Choose this charity in your dashboard and set your contribution percentage.
              </p>
              <div className="mt-4 space-y-2">
                <Link href="/signup">
                  <Button className="w-full">Sign up and support</Button>
                </Link>
                <Link href={`/subscribe?charity=${charity.slug}`}>
                  <Button variant="outline" className="w-full">Subscribe now</Button>
                </Link>
                <Link href={`/donate?charity=${charity.slug}`}>
                  <Button variant="ghost" className="w-full">Donate independently</Button>
                </Link>
              </div>
              {charity.website_url && (
                <a
                  href={charity.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1 text-sm text-emerald-600 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Visit official website
                </a>
              )}
            </Card>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 lg:px-8">
          <h2 className="mb-4 text-2xl font-bold text-slate-900">Upcoming events</h2>
          {events && events.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {events.map((event) => (
                <EventCard key={event.id} event={event as CharityEvent} />
              ))}
            </div>
          ) : (
            <Card>
              <p className="text-sm text-slate-500">No upcoming events listed yet.</p>
            </Card>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}

function EventCard({ event }: { event: CharityEvent }) {
  return (
    <Card>
      <h3 className="text-lg font-semibold text-slate-900">{event.title}</h3>
      {event.description && <p className="mt-2 text-sm text-slate-600">{event.description}</p>}
      <div className="mt-4 space-y-1 text-sm text-slate-500">
        {event.event_date && (
          <p className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4" />
            {new Date(event.event_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
          </p>
        )}
        {event.location && (
          <p className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4" />
            {event.location}
          </p>
        )}
      </div>
    </Card>
  );
}
