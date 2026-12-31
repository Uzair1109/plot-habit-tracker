"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import AuthShell from "@/components/AuthShell";
import { Icon } from "@/components/icons";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/` },
      });
      if (authError) throw authError;
      if (data.session) window.location.assign("/");
      else setMessage("Check your email for a confirmation link, then sign in.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      kicker="Start growing"
      title="Create your account."
      description="One calm home for your days, your money, your goals and the small rituals that hold them together. Build something that lasts."
      footer={<>Already have an account? <Link href="/login" className="link-arrow ml-1 align-baseline"><span>Sign in</span><Icon name="arrowRight" className="h-3.5 w-3.5" /></Link></>}
    >
      <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
        <label className="block">
          <span className="field-label">Email</span>
          <input className="field" type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block">
          <span className="field-label">Password</span>
          <input className="field" type="password" autoComplete="new-password" minLength={8} required placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
          <span className="mt-1.5 block text-[11px] font-medium text-muted">Use at least 8 characters.</span>
        </label>

        {error ? (
          <p role="alert" className="animate-plot-pop flex items-start gap-2 rounded-2xl border border-line bg-recessed/60 px-3.5 py-3 text-[12.5px] font-medium leading-relaxed text-ink">
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--danger)" }} />
            <span>{error}</span>
          </p>
        ) : null}
        {message ? (
          <p role="status" className="animate-plot-pop flex items-start gap-2 rounded-2xl border border-line bg-accent-soft/60 px-3.5 py-3 text-[12.5px] font-medium leading-relaxed text-ink">
            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span>{message}</span>
          </p>
        ) : null}

        <button type="submit" className="btn btn-primary mt-2 w-full !py-3" disabled={loading}>
          {loading ? <><Icon name="rotate" className="spin-slow h-4 w-4" />Creating account…</> : <>Create account<Icon name="arrowRight" className="h-4 w-4" /></>}
        </button>
      </form>

      <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-dashed border-line bg-recessed/30 px-3.5 py-3">
        <Icon name="sparkles" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <p className="text-[11.5px] font-medium leading-relaxed text-muted">
          Want to look first? <Link href="/?preview=1" className="font-semibold text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent">Explore the local preview</Link> — no account needed.
        </p>
      </div>
    </AuthShell>
  );
}
