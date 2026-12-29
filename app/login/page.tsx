'use client';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      window.location.assign('/');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to sign in.'); }
    finally { setLoading(false); }
  }
  return <main className="min-h-screen flex items-center justify-center px-5 py-12">
    <section className="w-full max-w-[390px]">
      <Link href="/" className="text-[22px] font-semibold tracking-[-0.06em]">plot<span className="text-[#4A6741]">.</span></Link>
      <p className="mt-12 text-[11px] uppercase tracking-[.16em] text-[#6B6B66]">Welcome back</p>
      <h1 className="mt-2 text-[28px] font-medium tracking-[-.04em]">Sign in to your garden.</h1>
      <p className="mt-2 text-sm text-[#6B6B66]">A little progress, every day.</p>
      <form onSubmit={submit} className="mt-9 space-y-4">
        <label className="block text-xs text-[#6B6B66]">Email<input className="field mt-2" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} /></label>
        <label className="block text-xs text-[#6B6B66]">Password<input className="field mt-2" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} /></label>
        {error && <p className="text-sm text-[#D94F4F]" role="alert">{error}</p>}
        <button className="btn-primary w-full mt-2" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="mt-6 text-sm text-[#6B6B66]">New to Plot? <Link className="text-[#1A1A1A] underline underline-offset-4" href="/signup">Create an account</Link></p>
    </section>
  </main>;
}
