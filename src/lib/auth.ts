import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Profile, Wilaya } from '@/types/database';

export interface UserContext {
  userId: string;
  email: string;
  profile: Profile | null;
  wilaya: Wilaya | null;
}

export async function getCurrentUserContext(): Promise<UserContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle<Profile>();

  let wilaya: Wilaya | null = null;
  const { data: mapping } = await supabase
    .from('wilaya_admins')
    .select('wilaya_id')
    .eq('user_id', user.id)
    .maybeSingle<{ wilaya_id: string }>();

  if (mapping?.wilaya_id) {
    const { data: w } = await supabase
      .from('wilayas')
      .select('*')
      .eq('id', mapping.wilaya_id)
      .maybeSingle<Wilaya>();
    wilaya = w ?? null;
  }

  return {
    userId: user.id,
    email: user.email ?? '',
    profile: profile ?? null,
    wilaya,
  };
}

export async function requireSuperAdmin(): Promise<UserContext> {
  const ctx = await getCurrentUserContext();
  if (!ctx) redirect('/login?next=/admin');
  if (ctx.profile?.role !== 'super_admin') {
    if (ctx.wilaya) redirect('/dashboard');
    redirect('/login');
  }
  return ctx;
}

export async function requireWilayaAdmin(): Promise<
  UserContext & { wilaya: Wilaya }
> {
  const ctx = await getCurrentUserContext();
  if (!ctx) redirect('/login?next=/dashboard');
  if (ctx.profile?.role === 'super_admin' && !ctx.wilaya) {
    redirect('/admin');
  }
  if (!ctx.wilaya) {
    redirect('/login?error=no_wilaya');
  }
  return { ...ctx, wilaya: ctx.wilaya };
}
