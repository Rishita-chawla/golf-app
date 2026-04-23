import { createServerSupabaseClient } from '@/lib/supabase/server';
import { type EmailOtpType } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const authErrorDescription = searchParams.get('error_description');
  const next = searchParams.get('next') ?? '/dashboard';
  const supabase = createServerSupabaseClient();
  const getSafeRedirect = (target: string) => {
    if (target.startsWith('/')) return `${origin}${target}`;
    return `${origin}/dashboard`;
  };

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await persistSignupCharitySelection(supabase);
      return NextResponse.redirect(getSafeRedirect(next));
    }
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (!error) {
      await persistSignupCharitySelection(supabase);
      return NextResponse.redirect(getSafeRedirect(next));
    }
  }

  const loginUrl = new URL('/login', origin);
  loginUrl.searchParams.set('error', 'auth_callback_error');
  if (authErrorDescription) {
    loginUrl.searchParams.set('error_description', authErrorDescription);
  }
  return NextResponse.redirect(loginUrl.toString());
}

async function persistSignupCharitySelection(supabase: ReturnType<typeof createServerSupabaseClient>) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const charityId = user.user_metadata?.signup_charity_id as string | undefined;
  const percentageRaw = user.user_metadata?.signup_charity_percentage;
  const charityPercentage = Number.isFinite(Number(percentageRaw)) ? Number(percentageRaw) : 10;

  if (charityId) {
    await supabase
      .from('user_charities')
      .upsert(
        {
          user_id: user.id,
          charity_id: charityId,
          selected_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
  }

  const sanitizedPercentage = Math.max(10, Math.min(100, charityPercentage));
  await supabase
    .from('subscriptions')
    .update({ charity_percentage: sanitizedPercentage })
    .eq('user_id', user.id)
    .eq('status', 'active');
}
