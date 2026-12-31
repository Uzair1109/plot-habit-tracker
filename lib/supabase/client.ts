import { createBrowserClient } from '@supabase/ssr';

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Missing Supabase environment variables. Check .env.local.');
  return createBrowserClient(url, key);
}

/** Returns a browser client when Supabase is configured, otherwise null for local mode. */
export function createOptionalClient() {
  return isSupabaseConfigured() ? createClient() : null;
}
