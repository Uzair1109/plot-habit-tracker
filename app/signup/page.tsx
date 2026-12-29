'use client';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function SignupPage() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [message, setMessage] = useState(''); const [loading, setLoading] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setError(''); setMessage(''); setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/` } });
      if (error) throw error;
      if (data.session) window.location.assign('/');
      else setMessage('Check your email for a confirmation link, then sign in.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to create account.'); }
    finally { setLoading(false); }
  }
  return <main className="min-h-screen flex items-center justify-center px-5 py-12">
    <section className="w-full max-w-[390px]">
      <Link href="/" className="text-[22px] font-semibold tracking-[-0.06em]">plot<span className="text-[#4A6741]">.</span></Link>
      <p className="mt-12 text-[11px] uppercase tracking-[.16em] text-[#6B6B66]">Start growing</p>
      <h1 className="mt-2 text-[28px] font-medium tracking-[-.04em]">Create your account.</h1>
      <p className="mt-2 text-sm text-[#6B6B66]">Build something that lasts.</p>
      <form onSubmit={submit} className="mt-9 space-y-4">
        <label className="block text-xs text-[#6B6B66]">Email<input className="field mt-2" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} /></label>
        <label className="block text-xs text-[#6B6B66]">Password<input className="field mt-2" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} /><span className="mt-1 block text-[11px]">Use at least 8 characters.</span></label>
        {error && <p className="text-sm text-[#D94F4F]" role="alert">{error}</p>}
        {message && <p className="text-sm text-[#4A6741]" role="status">{message}</p>}
        <button className="btn-primary w-full mt-2" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="mt-6 text-sm text-[#6B6B66]">Already have an account? <Link className="text-[#1A1A1A] underline underline-offset-4" href="/login">Sign in</Link></p>
    </section>
  </main>;
}
