"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import AuthShell from "@/components/AuthShell";
import { Icon } from "@/components/icons";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) throw authError;
      window.location.assign("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      kicker="Welcome back"
      title="Sign in to your garden."
      description="Your habits, notes and plans are waiting exactly where you left them. A little progress, every day."
      footer={<>New to Plot? <Link href="/signup" className="link-arrow ml-1 align-baseline"><span>Create an account</span><Icon name="arrowRight" className="h-3.5 w-3.5" /></Link></>}
    >
      <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
        <label className="block">
          <span className="field-label">Email</span>
          <input className="field" type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block">
          <span className="field-label">Password</span>
          <input className="field" type="password" autoComplete="current-password" required placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>

        {error ? (
          <p role="alert" className="animate-plot-pop flex items-start gap-2 rounded-2xl border border-line bg-recessed/60 px-3.5 py-3 text-[12.5px] font-medium leading-relaxed text-ink">
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--danger)" }} />
            <span>{error}</span>
          </p>
        ) : null}

        <button type="submit" className="btn btn-primary mt-2 w-full !py-3" disabled={loading}>
          {loading ? <><Icon name="rotate" className="spin-slow h-4 w-4" />Signing in…</> : <>Sign in<Icon name="arrowRight" className="h-4 w-4" /></>}
        </button>
      </form>

      <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-dashed border-line bg-recessed/30 px-3.5 py-3">
        <Icon name="sparkles" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <p className="text-[11.5px] font-medium leading-relaxed text-muted">
          Just looking around? <Link href="/?preview=1" className="font-semibold text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent">Open the local preview</Link> — no account needed, sample data stays in this browser.
        </p>
      </div>
    </AuthShell>
  );
}
