"use client";

import type { HabitStat, WorkspaceData } from "@/lib/types";
import { daysBetween, formatMediumDate, minutesLabel } from "@/lib/dates";
import { TiltCard } from "../../interactions";
import { Icon } from "../../icons";
import { CardHead, Panel, ProgressBar } from "../../ui";

const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 } as const;

function dueCopy(date: string, today: string): string {
  const diff = daysBetween(today, date);
  if (diff < 0) return `Overdue by ${Math.abs(diff)} ${Math.abs(diff) === 1 ? "day" : "days"}`;
  if (diff === 0) return "Due today";
  if (diff === 1) return "Due tomorrow";
  return `Due ${formatMediumDate(date)}`;
}

export function FocusCard({
  workspace, todayStr, onToggleTask, onOpenTimer,
}: { workspace: WorkspaceData; todayStr: string; onToggleTask: (id: string) => void; onOpenTimer: () => void }) {
  const pending = workspace.tasks.filter((t) => !t.completed).sort((a, b) => {
    const aOver = a.dueDate < todayStr ? -1 : 0;
    const bOver = b.dueDate < todayStr ? -1 : 0;
    return aOver - bOver || PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.dueDate.localeCompare(b.dueDate);
  });
  const top = pending.slice(0, 3);
  const focus = top[0];
  const workBlock = workspace.blocks
    .filter((b) => b.date === todayStr && b.kind === "planned" && b.category === "work")
    .sort((a, b) => a.start - b.start)[0];

  return (
    <TiltCard className="lg:col-span-7" intensity={2.2}>
      <section className="ambient-sheen relative flex h-full min-h-[280px] flex-col justify-between overflow-hidden rounded-[22px] p-5 shadow-[var(--shadow-card)] sm:p-7"
        style={{ background: "radial-gradient(120% 150% at 100% 0%, color-mix(in srgb, var(--on-accent) 15%, transparent), transparent 58%), var(--accent)", color: "var(--on-accent)" }}>
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border opacity-20" style={{ borderColor: "var(--on-accent)" }} />
        <div className="pointer-events-none absolute -right-4 -top-8 h-40 w-40 rounded-full border opacity-15" style={{ borderColor: "var(--on-accent)" }} />
        <div className="relative flex items-start justify-between gap-4">
          <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em]"
            style={{ background: "color-mix(in srgb, var(--on-accent) 15%, transparent)" }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--on-accent)", animation: "pulseSoft 2.4s ease-in-out infinite" }} />
            Today&apos;s focus
          </span>
          {focus ? <span className="nums text-[11.5px] font-semibold opacity-75">01 / {String(top.length).padStart(2, "0")}</span> : null}
        </div>

        {focus ? (
          <div className="relative mt-6">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] opacity-75">
              {focus.category === "work" ? "Work" : "Personal"} · {focus.priority} priority
            </p>
            <h2 className="mt-2 max-w-[18ch] font-serif text-[clamp(1.85rem,3.4vw,2.65rem)] leading-[1.02] tracking-[-0.03em]">{focus.title}</h2>
            <p className="mt-2.5 max-w-md text-[13px] leading-relaxed opacity-80">
              One clear thing before the day asks for your attention. Protect the first block; let the rest be lighter.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11.5px] font-semibold" style={{ background: "color-mix(in srgb, var(--on-accent) 14%, transparent)" }}>
                <Icon name="clock" className="h-3.5 w-3.5" />
                {workBlock ? `${minutesLabel(workBlock.start)} – ${minutesLabel(workBlock.end)}` : "Find a 90-minute window"}
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11.5px] font-semibold" style={{ background: "color-mix(in srgb, var(--on-accent) 14%, transparent)" }}>
                <Icon name="flag" className="h-3.5 w-3.5" />{dueCopy(focus.dueDate, todayStr)}
              </span>
            </div>
          </div>
        ) : (
          <div className="relative mt-6">
            <h2 className="font-serif text-[clamp(1.85rem,3.4vw,2.65rem)] leading-[1.02] tracking-[-0.03em]">A clear page.</h2>
            <p className="mt-2.5 max-w-md text-[13px] leading-relaxed opacity-80">Nothing is pressing. Choose one slow, meaningful thing — or leave the margin empty on purpose.</p>
          </div>
        )}

        <div className="relative mt-6 flex flex-col gap-4">
          {focus ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button type="button" onClick={() => onToggleTask(focus.id)} className="btn btn-sm"
                style={{ background: "var(--on-accent)", color: "var(--accent)", boxShadow: "0 10px 22px -14px rgba(0,0,0,.4)" }}>
                <Icon name="check" className="h-3.5 w-3.5" />Mark done
              </button>
              <button type="button" onClick={onOpenTimer} className="btn btn-sm border"
                style={{ borderColor: "color-mix(in srgb, var(--on-accent) 36%, transparent)", color: "var(--on-accent)" }}>
                <Icon name="play" className="h-3.5 w-3.5" />Start focus
              </button>
            </div>
          ) : null}
          {top.length > 1 ? (
            <ul className="space-y-1.5 border-t pt-3.5" style={{ borderColor: "color-mix(in srgb, var(--on-accent) 18%, transparent)" }}>
              {top.slice(1).map((task, i) => (
                <li key={task.id} className="flex items-center gap-3 text-[12.5px]">
                  <span className="nums w-5 shrink-0 text-[11px] font-semibold opacity-65">{String(i + 2).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1 truncate font-medium opacity-90">{task.title}</span>
                  <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold opacity-70">{dueCopy(task.dueDate, todayStr)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>
    </TiltCard>
  );
}

export function CategoryCard({
  workspace, habitStats, todayStr,
}: { workspace: WorkspaceData; habitStats: HabitStat[]; todayStr: string }) {
  const logToday = new Set(workspace.routineLog[todayStr] ?? []);
  const todayDow = new Date(`${todayStr}T12:00:00`).getDay();
  const workDone = workspace.tasks.filter((t) => t.completed).length;
  const workTotal = workspace.tasks.length;

  const fitHabits = habitStats.filter((h) => h.category === "Fitness");
  const fitBlock = workspace.blocks.some((b) => b.date === todayStr && b.category === "fitness");
  const fitDone = fitHabits.filter((h) => h.completedToday).length + (fitBlock && (workspace.routineLog[todayStr]?.includes("workout-done") ?? false) ? 1 : 0);
  const fitTotal = fitHabits.length + (fitBlock ? 1 : 0);

  const selfHabits = habitStats.filter((h) => h.category === "Self-care");
  const selfSteps = workspace.routines.filter((r) => r.area === "self-care" && r.days.includes(todayDow)).flatMap((r) => r.steps);
  const selfDone = selfHabits.filter((h) => h.completedToday).length + selfSteps.filter((s) => logToday.has(s.id)).length;
  const selfTotal = selfHabits.length + selfSteps.length;

  const rows = [
    { label: "Work", icon: "briefcase" as const, done: workDone, total: workTotal, note: "tasks moved forward" },
    { label: "Fitness", icon: "dumbbell" as const, done: fitDone, total: fitTotal, note: "movement & training" },
    { label: "Self-care", icon: "leaf" as const, done: selfDone, total: selfTotal, note: "rituals kept today" },
  ];
  const overall = rows.reduce((sum, r) => sum + r.done, 0);
  const total = rows.reduce((sum, r) => sum + r.total, 0);
  const overallPct = total > 0 ? Math.round((overall / total) * 100) : 0;

  return (
    <Panel className="flex flex-col p-5 sm:p-6 lg:col-span-7">
      <CardHead eyebrow="Category progress" title="Where the day went"
        action={<span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-accent-soft px-3 py-1.5 text-[11.5px] font-semibold text-ink"><span className="nums">{overallPct}%</span> overall</span>} />
      <div className="mt-5 space-y-4">
        {rows.map((row) => {
          const pct = row.total > 0 ? Math.round((row.done / row.total) * 100) : 0;
          return (
            <div key={row.label}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-recessed text-ink"><Icon name={row.icon} className="h-3.5 w-3.5" /></span>
                  <span className="text-[13px] font-semibold text-ink">{row.label}</span>
                  <span className="hidden text-[11.5px] font-medium text-muted sm:inline">· {row.note}</span>
                </div>
                <span className="shrink-0 whitespace-nowrap text-[11.5px] font-semibold text-muted">
                  <span className="nums text-ink">{row.done}</span> / <span className="nums">{row.total}</span>
                  <span className="ml-1.5 nums text-ink">{pct}%</span>
                </span>
              </div>
              <ProgressBar value={pct} label={`${row.label} progress`} height={7} />
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
