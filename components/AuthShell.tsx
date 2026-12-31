import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons";

const POINTS: Array<{ icon: IconName; title: string; note: string }> = [
  { icon: "leaf", title: "Habits that grow gently", note: "Streaks, rest passes and a koi pond that reflects the day." },
  { icon: "clock", title: "Time you can actually see", note: "A day timeline, orbit clocks and four kinds of timer." },
  { icon: "wallet", title: "Money and goals in one place", note: "Budgets, savings, milestones and a wall of gentle reminders." },
];

export default function AuthShell({
  kicker, title, description, children, footer,
}: {
  kicker: string; title: string; description: string; children: ReactNode; footer: ReactNode;
}) {
  return (
    <main className="relative min-h-[100svh] overflow-x-clip px-3 py-3 sm:px-5 sm:py-5 lg:px-8 lg:py-7">
      <div className="mx-auto grid min-h-[calc(100svh-1.5rem)] w-full max-w-[1200px] overflow-hidden rounded-[26px] border border-line bg-surface shadow-[var(--shadow-card)] sm:min-h-[calc(100svh-2.5rem)] lg:grid-cols-12">
        <section className="relative hidden flex-col justify-between overflow-hidden p-9 lg:col-span-6 lg:flex xl:p-12"
          style={{ background: "radial-gradient(48rem 34rem at 8% 4%, color-mix(in srgb, var(--accent-soft) 80%, transparent), transparent 70%), var(--canvas)" }}>
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="inline-flex items-baseline gap-0.5 font-serif text-[1.45rem] font-semibold tracking-[-0.05em] text-ink" aria-label="Plot home">
              plot<span className="text-accent">.</span>
            </Link>
            <span className="chip"><span className="h-1.5 w-1.5 rounded-full bg-accent" />Personal life OS</span>
          </div>

          <div className="relative py-10">
            <p className="eyebrow mb-3 flex items-center gap-2"><span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />A quieter operating system</p>
            <h2 className="max-w-[460px] font-serif text-[clamp(2.4rem,4.3vw,3.7rem)] leading-[0.99] tracking-[-0.045em] text-ink">
              Make room for a life you recognize.
            </h2>
            <p className="mt-5 max-w-[420px] text-[13.5px] leading-relaxed text-muted">
              Habits, time, goals, money and routines gathered onto one calm sheet of paper. No noise, no guilt — just a clearer view of what matters.
            </p>

            <ul className="mt-8 space-y-3">
              {POINTS.map((point) => (
                <li key={point.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-accent shadow-[var(--shadow-card)]">
                    <Icon name={point.icon} className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-[12.5px] font-semibold text-ink">{point.title}</span>
                    <span className="block text-[11.5px] font-medium leading-relaxed text-muted">{point.note}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative overflow-hidden rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow !text-[10px]">Today&apos;s rhythm</p>
                <p className="mt-1 font-serif text-[1.12rem] leading-tight tracking-[-0.02em] text-ink">A steady, unhurried day</p>
              </div>
              <span className="chip chip-accent"><Icon name="check" className="h-3 w-3" />3 of 6 kept</span>
            </div>
            <div className="mt-3.5 grid grid-cols-3 gap-2">
              {[{ label: "Habits", value: 50 }, { label: "Water", value: 62 }, { label: "Focus", value: 75 }].map((row) => (
                <div key={row.label}>
                  <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-muted"><span>{row.label}</span><span className="nums text-ink">{row.value}%</span></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-recessed"><div className="h-full rounded-full bg-accent" style={{ width: `${row.value}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-6 xl:p-14">
          <header className="flex items-center justify-between gap-3">
            <Link href="/" className="inline-flex items-baseline gap-0.5 font-serif text-[1.35rem] font-semibold tracking-[-0.05em] text-ink lg:hidden" aria-label="Plot home">
              plot<span className="text-accent">.</span>
            </Link>
            <span className="hidden lg:block" />
            <Link href="/?preview=1" className="link-arrow"><span>Explore local preview</span><Icon name="arrowRight" className="h-3.5 w-3.5" /></Link>
          </header>

          <div className="mx-auto w-full max-w-[400px] py-10 sm:py-14">
            <p className="eyebrow mb-2.5 flex items-center gap-2"><span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />{kicker}</p>
            <h1 className="font-serif text-[clamp(2.1rem,5vw,2.9rem)] leading-[1.02] tracking-[-0.04em] text-ink">{title}</h1>
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{description}</p>
            {children}
          </div>

          <footer className="text-[12.5px] font-medium text-muted">{footer}</footer>
        </section>
      </div>
    </main>
  );
}
