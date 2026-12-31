"use client";

import { useMemo } from "react";
import type { HabitLogRow, HabitStat, RestPassRow, WorkspaceData } from "@/lib/types";
import { getWeekDays } from "@/lib/dates";
import KoiPondBanner from "../KoiPondBanner";
import { Icon } from "../icons";
import { CardHead, PageHeading, Panel } from "../ui";
import { HabitCard } from "./habits/HabitCard";
import { QuickAddHabit } from "./habits/QuickAddHabit";
import { YearPixels } from "./habits/YearPixels";

export default function HabitsView({
  workspace, habitStats, logs, restPasses, todayStr, availablePasses, pondColor, dark, onToggleDark,
  onToggleHabit, onSpendRestPass, onAddHabit, onDeleteHabit, onTogglePause, onToggleFavorite,
}: {
  workspace: WorkspaceData; habitStats: HabitStat[]; logs: HabitLogRow[]; restPasses: RestPassRow[]; todayStr: string;
  availablePasses: number; pondColor: string; dark: boolean; onToggleDark: () => void;
  onToggleHabit: (id: string) => void; onSpendRestPass: (id: string) => void; onAddHabit: (title: string, plantType: string) => void;
  onDeleteHabit: (id: string) => void; onTogglePause: (id: string) => void; onToggleFavorite: (id: string) => void;
}) {
  const week = useMemo(() => getWeekDays(todayStr), [todayStr]);
  const logSet = useMemo(() => new Set(logs.map((l) => `${l.habit_id}:${l.completed_date}`)), [logs]);
  const passSet = useMemo(() => new Set(restPasses.map((p) => `${p.habit_id}:${p.pass_date}`)), [restPasses]);
  const weekLogs = logs.filter((l) => week.some((d) => d.date === l.completed_date)).length;
  const weekPossible = Math.max(1, habitStats.filter((h) => !h.paused).length * 7);
  const weeklyRate = Math.min(100, Math.round((weekLogs / weekPossible) * 100));
  const bestStreak = habitStats.reduce((m, h) => Math.max(m, h.bestStreak), 0);
  const doneToday = habitStats.filter((h) => h.completedToday).length;

  return (
    <div className="animate-plot-in space-y-4">
      <PageHeading kicker="Habits & rituals" title="Small things, kept." description="Every habit is a small plant. Tick it, rest it, or press pause — consistency is allowed to be gentle."
        actions={<QuickAddHabit onAdd={onAddHabit} />} />

      <KoiPondBanner habits={habitStats.map((h) => ({ id: h.id, title: h.title, completedToday: h.completedToday, currentStreak: h.currentStreak }))}
        pondColor={pondColor} dark={dark} onToggleDark={onToggleDark} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Done today", value: `${doneToday}/${habitStats.length}`, icon: "check" as const, note: "habits kept" },
          { label: "This week", value: `${weeklyRate}%`, icon: "trendUp" as const, note: `${weekLogs} ticks so far` },
          { label: "Longest streak", value: `${bestStreak}d`, icon: "flame" as const, note: "your best run" },
          { label: "Rest passes", value: String(availablePasses), icon: "droplet" as const, note: "earned, ready to use" },
        ].map((stat) => (
          <Panel key={stat.label} className="flex items-center gap-3 p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent"><Icon name={stat.icon} className="h-4 w-4" /></span>
            <div className="min-w-0">
              <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">{stat.label}</p>
              <p className="nums font-serif text-[1.5rem] leading-tight tracking-[-0.03em] text-ink">{stat.value}</p>
              <p className="truncate text-[10.5px] font-medium text-muted">{stat.note}</p>
            </div>
          </Panel>
        ))}
      </div>

      {habitStats.length === 0 ? (
        <Panel className="p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent"><Icon name="leaf" className="h-5 w-5" /></span>
          <h2 className="mt-3 font-serif text-[1.5rem] tracking-[-0.02em] text-ink">An empty garden bed.</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">Plant your first habit with the plus button above. Start with something so small it feels almost too easy.</p>
        </Panel>
      ) : (
        <section aria-label="Your habits" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {habitStats.map((habit) => (
            <HabitCard key={habit.id} habit={habit} logs={logs} restPasses={restPasses} todayStr={todayStr}
              availablePasses={availablePasses} onToggle={onToggleHabit} onSpendPass={onSpendRestPass} onDelete={onDeleteHabit}
              onTogglePause={onTogglePause} onToggleFavorite={onToggleFavorite} />
          ))}
        </section>
      )}

      <Panel className="p-5 sm:p-6">
        <CardHead eyebrow="This week" title="Seven-day rhythm"
          action={<span className="chip"><span className="nums font-bold text-ink">{weekLogs}</span> ticks · <span className="nums font-bold text-ink">{weeklyRate}%</span></span>} />
        {habitStats.length === 0 ? (
          <p className="mt-4 text-[12.5px] font-medium text-muted">Your weekly rhythm will appear here once a habit is planted.</p>
        ) : (
          <div className="no-bar mt-4 overflow-x-auto">
            <div className="min-w-[590px]">
              <div className="grid grid-cols-[minmax(150px,1.5fr)_repeat(7,minmax(44px,1fr))_64px] items-center gap-x-2 px-1 pb-2">
                <span className="eyebrow">Habit</span>
                {week.map((day) => (
                  <span key={day.date} className={`text-center text-[10.5px] font-semibold uppercase tracking-[0.06em] ${day.date === todayStr ? "text-ink" : "text-muted"}`}>
                    {day.weekdayShort}<br /><span className="nums text-[12px] font-bold">{day.dayNum}</span>
                  </span>
                ))}
                <span className="eyebrow text-right">Week</span>
              </div>
              <ul className="divide-line">
                {habitStats.map((habit) => {
                  const weekDone = week.filter((d) => logSet.has(`${habit.id}:${d.date}`)).length;
                  return (
                    <li key={habit.id} className="grid grid-cols-[minmax(150px,1.5fr)_repeat(7,minmax(44px,1fr))_64px] items-center gap-x-2 px-1 py-2.5">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${habit.completedToday ? "bg-accent" : "bg-line-strong"}`} />
                        <span className={`truncate text-[12.5px] font-semibold ${habit.paused ? "text-muted" : "text-ink"}`}>{habit.title}</span>
                      </span>
                      {week.map((day) => {
                        const done = logSet.has(`${habit.id}:${day.date}`), pass = passSet.has(`${habit.id}:${day.date}`);
                        const future = day.date > todayStr;
                        return (
                          <span key={day.date} className="mx-auto flex h-8 w-8 items-center justify-center rounded-[10px] border transition-transform duration-150 hover:scale-105"
                            title={`${habit.title} · ${day.date}: ${done ? "Completed" : pass ? "Rest pass" : future ? "Upcoming" : "Not logged"}`}
                            style={{
                              background: done ? "var(--accent)" : pass ? "color-mix(in srgb, var(--water) 24%, var(--surface))" : "var(--recessed)",
                              borderColor: day.date === todayStr ? "var(--ink)" : done || pass ? "transparent" : "var(--line)",
                              color: done ? "var(--on-accent)" : pass ? "var(--water)" : "var(--muted)",
                              opacity: future && !done ? 0.5 : 1,
                            }}>
                            {done ? <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.4} /> : pass ? <Icon name="droplet" className="h-3.5 w-3.5" /> : <span className="h-1 w-1 rounded-full bg-line-strong" />}
                          </span>
                        );
                      })}
                      <span className="nums text-right text-[12px] font-bold text-ink">{weekDone}<span className="font-medium text-muted">/7</span></span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </Panel>

      <YearPixels workspace={workspace} habitStats={habitStats} logs={logs} todayStr={todayStr} />
    </div>
  );
}
