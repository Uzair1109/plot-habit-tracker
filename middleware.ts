import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
    setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  const isLocalPreview = path === '/' && request.nextUrl.searchParams.get('preview') === '1';
  if (!user && path === '/' && !isLocalPreview) {
    const login = request.nextUrl.clone(); login.pathname = '/login'; return NextResponse.redirect(login);
  }
  if (user && (path === '/login' || path === '/signup')) {
    const home = request.nextUrl.clone(); home.pathname = '/'; return NextResponse.redirect(home);
  }
  return response;
}

export const config = { matcher: ['/', '/login', '/signup'] };
